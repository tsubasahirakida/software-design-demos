import { serve } from '@hono/node-server'
import type { Hono } from 'hono'
import { DatabaseSync } from 'node:sqlite'
import { compose } from '../src/compose.js'

type Call = (
  method: 'GET' | 'POST',
  path: string,
  who?: { user: string; role?: string },
  body?: unknown,
) => Promise<string>

// 空いているポートでサーバを起動し、要求を送り終えたら止める
async function withServer(app: Hono, run: (call: Call) => Promise<void>) {
  const { server, port } = await new Promise<{
    server: ReturnType<typeof serve>
    port: number
  }>((resolve) => {
    const server = serve({ fetch: app.fetch, port: 0 }, (info) =>
      resolve({ server, port: info.port }),
    )
  })

  const call: Call = async (method, path, who, body) => {
    const headers: Record<string, string> = {}
    if (who) headers['x-user-id'] = who.user
    if (who?.role) headers['x-role'] = who.role
    // 通知はハンドラの中で出るので、要求の行を先に表示する
    const actor = [who?.user, who?.role].filter(Boolean).join(', ')
    console.log(`${method} ${path}${actor && ` (${actor})`}`)
    const response = await fetch(`http://localhost:${port}${path}`, {
      method,
      headers,
      body: body === undefined ? null : JSON.stringify(body),
    })
    const text = await response.text()
    console.log(`  -> ${response.status} ${text}`)
    return text
  }

  try {
    await run(call)
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()))
    })
  }
}

const sato = { user: 'sato' }
const suzuki = { user: 'suzuki', role: 'manager' }
const takahashi = { user: 'takahashi', role: 'accounting' }

async function submit(call: Call, amount: number): Promise<string> {
  const created = await call('POST', '/reports', sato)
  const url = `/reports/${(JSON.parse(created) as { id: string }).id}`
  await call('POST', `${url}/items`, sato, {
    date: '2026-12-02',
    category: 'transport',
    amount,
    memo: '',
  })
  await call('POST', `${url}/submit`, sato)
  return url
}

console.log('== 読む側を分けた HTTP ==')
{
  using db = new DatabaseSync(':memory:')
  const { app } = compose(db)
  await withServer(app, async (call) => {
    for (const amount of [1200, 3000]) {
      const url = await submit(call, amount)
      if (amount === 1200) await call('POST', `${url}/approve`, suzuki)
    }
    await call('GET', '/reports/pending')
    await call('GET', '/reports/monthly-totals')
  })
}

console.log('\n== 10万円以上：経理の承認と支払いまで ==')
{
  using db = new DatabaseSync(':memory:')
  const { app, payment } = compose(db)
  await withServer(app, async (call) => {
    const url = await submit(call, 120_000)
    await call('POST', `${url}/approve`, suzuki)
    await call('GET', '/reports/pending')
    await call('POST', `${url}/approve`, takahashi)
    await call('POST', `${url}/pay`, takahashi)
    await call('GET', '/reports')
  })
  console.log(
    '支払いモジュールの記録:',
    payment.list().map((p) => `${p.payeeId} ${p.amountYen}円 ${p.status}`),
  )

  console.log('\n== テーブルと持ち主 ==')
  const tables = db
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table'")
    .all()
    .map((row) => String(row.name))
    .sort()
  for (const name of tables) {
    console.log(`${name.split('_')[0]?.padEnd(13)}${name}`)
  }
}
