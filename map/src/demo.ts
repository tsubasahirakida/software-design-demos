import { serve } from '@hono/node-server'
import type { Hono } from 'hono'
import { createApp as createChangedApp } from './app-with-change.js'
import { createApp } from './app.js'
import { printChangedPlaces } from './diff.js'

type Call = (
  method: 'GET' | 'POST',
  path: string,
  who?: { user: string; role?: string },
  body?: unknown,
) => Promise<void>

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
    console.log(`  -> ${response.status} ${await response.text()}`)
  }

  try {
    await run(call)
  } finally {
    server.close()
  }
}

const sato = { user: 'sato' }
const satoAsManager = { user: 'sato', role: 'manager' }
const suzuki = { user: 'suzuki', role: 'manager' }
const takahashi = { user: 'takahashi', role: 'accounting' }

console.log('== 最初の版 (app.ts) ==')
await withServer(createApp(), async (call) => {
  await call('POST', '/reports', sato)
  await call('POST', '/reports/1/items', sato, {
    date: '2026-12-01',
    category: 'transport',
    amount: 1200,
    memo: '客先への往復',
  })
  await call('POST', '/reports/1/submit', sato)
  await call('POST', '/reports/1/approve', satoAsManager)
  await call('POST', '/reports/1/approve', suzuki)
  await call('POST', '/reports/1/pay', takahashi)
  await call('GET', '/reports')
})

console.log('\n== 変更要求を入れた版 (app-with-change.ts) ==')
await withServer(createChangedApp(), async (call) => {
  await call('POST', '/reports', sato)
  await call('POST', '/reports/1/items', sato, {
    date: '2026-12-02',
    category: 'lodging',
    amount: 120_000,
    memo: '出張の宿泊',
  })
  await call('POST', '/reports/1/submit', sato)
  await call('POST', '/reports/1/approve', suzuki)
  await call('GET', '/reports')
  await call('POST', '/reports/1/approve', takahashi)
})

console.log('\n== app.ts と app-with-change.ts の違い ==')
printChangedPlaces()
