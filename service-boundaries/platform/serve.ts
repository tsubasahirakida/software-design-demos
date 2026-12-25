// 各サービスの main.ts の最後で呼ぶ
import { serve } from '@hono/node-server'
import { Hono } from 'hono'
import { drainCalls, RemoteError } from './call.js'

export function listen(routes: Hono) {
  const app = new Hono()
  // 相手を呼べなかったときは、500 ではなく 502 にする
  app.onError((error, c) => {
    if (error instanceof RemoteError) {
      return c.json({ error: error.message }, 502)
    }
    console.error(error)
    return c.json({ error: '内部エラー' }, 500)
  })
  app.get('/_calls', (c) => c.json(drainCalls()))
  app.route('/', routes)

  // ポート 0 で起動し、決まった番号を起動役に1行で知らせる
  serve({ fetch: app.fetch, port: 0, hostname: '127.0.0.1' }, (info) => {
    process.stdout.write(`PORT ${info.port}\n`)
  })

  // 起動役が先に終わったら、標準入力が閉じる。そのときは自分も終わる
  process.stdin.on('end', () => process.exit(0))
  process.stdin.resume()
}
