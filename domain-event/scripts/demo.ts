import { serve } from '@hono/node-server'
import type { Hono } from 'hono'
import { DatabaseSync } from 'node:sqlite'
import { createNaivePayments } from '../naive-receiver/payments.js'
import { compose } from '../src/compose.js'
import { reportId } from '../src/domain/model/ids.js'
import { createMemoryReports } from '../src/infrastructure/memory-reports.js'
import { buildApp } from '../src/main.js'
import { createPayments } from '../src/payment/payments.js'
import type { PublishedReportApproved } from '../src/published.js'
import { buildApp as buildWithAudit } from '../with-audit/main.js'
import { buildApp as buildSqliteApp } from '../with-sqlite/main.js'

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

// 前の章と同じ要求の並び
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

console.log('\n== SQLite の版 ==')
{
  using db = new DatabaseSync(':memory:')
  await withServer(buildSqliteApp(db), scenario)
}

console.log('\n== 監査の受け手を足した版 ==')
await withServer(buildWithAudit(), async (call) => {
  const url = await create(call, 1000)
  await call('POST', `${url}/submit`, sato)
  await call('POST', `${url}/approve`, suzuki)
})

console.log('\n== 保存のあと、配る前に止まる ==')
{
  const reports = createMemoryReports()
  const { app, payments } = compose(reports, {
    wrap: (publisher) => ({
      publish(events) {
        if (events.some((e) => e.type === 'ReportApproved')) {
          return Promise.reject(new Error('プロセスが止まった'))
        }
        return publisher.publish(events)
      },
    }),
  })
  // Hono が 500 にするときのスタックトレースは出さない
  app.onError((error, c) => c.json({ error: error.message }, 500))
  let id = ''
  await withServer(app, async (call) => {
    const url = await create(call, 1000)
    id = url.slice('/reports/'.length)
    await call('POST', `${url}/submit`, sato)
    await call('POST', `${url}/approve`, suzuki)
    await call('POST', `${url}/approve`, suzuki)
  })
  console.log('申請の状態:', (await reports.findById(reportId(id)))?.status)
  console.log('支払いの件数:', payments.list().length)
}

console.log('\n== 同じ出来事を2回受け取る ==')
{
  const event: PublishedReportApproved = {
    type: 'expense.report_approved',
    version: 1,
    eventId: '1/1/ReportApproved',
    reportId: '1',
    applicantId: 'sato',
    amountYen: 1200,
  }
  const naive = createNaivePayments()
  const idempotent = createPayments(() => Promise.resolve())
  for (let i = 0; i < 2; i++) {
    naive.onReportApproved(event)
    idempotent.onReportApproved(event)
  }
  console.log('冪等でない受け手の支払い:', naive.list().length, '件')
  console.log('冪等な受け手の支払い:', idempotent.list().length, '件')

  await idempotent.pay('1', 'accounting')
  idempotent.onReportApproved(event)
  console.log('支払ったあとに再び届いた状態:', idempotent.list()[0]?.status)
}

console.log('\n== 通知が失敗する ==')
{
  const { app, payments } = compose(createMemoryReports(), {
    notifier: {
      send() {
        throw new Error('メールサーバに届かない')
      },
    },
  })
  await withServer(app, async (call) => {
    const url = await create(call, 1000)
    await call('POST', `${url}/submit`, sato)
    await call('POST', `${url}/approve`, suzuki)
  })
  console.log('支払いの件数:', payments.list().length)
}
