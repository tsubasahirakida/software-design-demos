import { serve } from '@hono/node-server'
import type { Hono } from 'hono'
import { memoChangedById } from '../object-reference/by-id.js'
import { memoChangedByReference } from '../object-reference/by-reference.js'
import {
  submitInDepartment,
  submitPerReport,
} from '../big-aggregate/concurrent-submit.js'
import * as oneAggregate from '../too-small/one-aggregate.js'
import * as separateItems from '../too-small/separate-items.js'
import { buildApp } from '../src/main.js'
import { buildApp as buildChangedApp } from '../with-change/main.js'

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
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()))
    })
  }
}

const sato = { user: 'sato' }
const satoAsManager = { user: 'sato', role: 'manager' }
const suzuki = { user: 'suzuki', role: 'manager' }
const takahashi = { user: 'takahashi', role: 'accounting' }

async function baseScenario(call: Call) {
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
}

console.log('== 変更要求の前 ==')
await withServer(buildApp(), baseScenario)

console.log('\n== 変更要求を入れた版 ==')
await withServer(buildChangedApp(), async (call) => {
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

console.log('\n== 10人が同時に提出する ==')
console.log('部署が集約:', submitInDepartment())
console.log('申請が集約:', await submitPerReport())

console.log('\n== 提出の最中に明細を足す ==')
console.log('明細が別の集約:', separateItems.submitWhileAddingItem())
console.log(
  '申請と明細が1つの集約:',
  await oneAggregate.submitWhileAddingItem(),
)

console.log('\n== 申請を保存したあとの、佐藤さんの上長 ==')
console.log('オブジェクトで参照:', memoChangedByReference())
console.log('ID で参照:', memoChangedById())
