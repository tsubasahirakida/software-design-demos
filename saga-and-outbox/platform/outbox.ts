// 送るメッセージを、業務のデータと同じ DB にためて、あとから送る
import type { DatabaseSync } from 'node:sqlite'

export type Message = { topic: string; body: unknown }

export function createOutbox(db: DatabaseSync, table: string) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS ${table} (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      topic TEXT NOT NULL, body TEXT NOT NULL, sent INTEGER NOT NULL DEFAULT 0
    )
  `)
  const insert = db.prepare(`INSERT INTO ${table} (topic, body) VALUES (?, ?)`)
  const unsent = db.prepare(`SELECT * FROM ${table} WHERE sent = 0 ORDER BY id`)
  const markSent = db.prepare(`UPDATE ${table} SET sent = 1 WHERE id = ?`)

  // 古い順に送る。失敗したら、順番を守るためにそこで止めて、次の回に回す
  async function flush(send: (message: Message) => Promise<void>) {
    for (const row of unsent.all()) {
      try {
        await send({
          topic: String(row.topic),
          body: JSON.parse(String(row.body)) as unknown,
        })
      } catch {
        return
      }
      // 送ったあと、ここまで来る前に落ちると、次の起動でもう一度送る
      markSent.run(Number(row.id))
    }
  }

  return {
    // 業務のデータを保存するトランザクションの中で呼ぶ
    add: ({ topic, body }: Message): void => {
      insert.run(topic, JSON.stringify(body))
    },
    // リレー：一定の間隔で、未送信を送る（polling publisher）
    startRelay(
      send: (message: Message) => Promise<void>,
      intervalMs = Number(process.env.OUTBOX_INTERVAL_MS ?? 100),
    ) {
      let running = false
      setInterval(() => {
        if (running) return
        running = true
        void flush(send).finally(() => {
          running = false
        })
      }, intervalMs)
    },
  }
}
