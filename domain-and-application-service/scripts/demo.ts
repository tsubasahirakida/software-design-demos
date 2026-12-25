import { serve } from '@hono/node-server'
import type { Hono } from 'hono'
import { DatabaseSync } from 'node:sqlite'
import { buildApp } from '../src/main.js'
import { buildApp as buildSqliteApp } from '../with-sqlite/main.js'
import { shapeOf } from './shape.js'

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
const tanaka = { user: 'tanaka', role: 'manager' }
const takahashi = { user: 'takahashi', role: 'accounting' }

const lodging = (amount: number) => ({
  date: '2026-12-02',
  category: 'lodging',
  amount,
  memo: '出張の宿泊',
})

async function create(call: Call, amount: number) {
  const created = await call('POST', '/reports', sato)
  const url = `/reports/${(JSON.parse(created) as { id: string }).id}`
  await call('POST', `${url}/items`, sato, lodging(amount))
  return url
}

async function scenario(call: Call) {
  const url = await create(call, 120_000)
  await call('POST', `${url}/submit`, sato)
  await call('POST', `${url}/approve`, tanaka)
  await call('POST', `${url}/approve`, suzuki)
  await call('POST', `${url}/approve`, takahashi)
  await call('POST', `${url}/pay`, takahashi)
  await call('GET', '/reports')
}

console.log('== メモリの版 ==')
await withServer(buildApp(), scenario)

console.log('\n== 月の上限 ==')
await withServer(buildApp(), async (call) => {
  const first = await create(call, 400_000)
  await call('POST', `${first}/submit`, sato)
  const second = await create(call, 100_001)
  await call('POST', `${second}/submit`, sato)
})

console.log('\n== SQLite の版 ==')
{
  using db = new DatabaseSync(':memory:')
  await withServer(buildSqliteApp(db), scenario)
}

console.log('\n== アプリケーションサービスの関数の行数と if の数 ==')
const service = new URL('../src/application/report-service.ts', import.meta.url)
for (const { name, lines, ifs } of shapeOf(service)) {
  console.log(`${name.padEnd(12)} ${String(lines).padStart(3)} 行  if ${ifs}`)
}
