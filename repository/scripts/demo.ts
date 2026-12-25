import { serve } from '@hono/node-server'
import type { Hono } from 'hono'
import { readFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { ExpenseItem } from '../src/domain/model/expense-item.js'
import {
  ExpenseReport,
  type Actor,
} from '../src/domain/model/expense-report.js'
import { employeeId, reportId } from '../src/domain/model/ids.js'
import { createSqliteReports } from '../src/infrastructure/sqlite-reports.js'
import { buildApp } from '../src/main.js'
import { createBloatedFake } from '../too-many-queries/bloated-fake.js'
import { createLeanFake } from '../too-many-queries/lean-fake.js'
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
const takahashi = { user: 'takahashi', role: 'accounting' }

async function scenario(call: Call) {
  const created = await call('POST', '/reports', sato)
  const url = `/reports/${(JSON.parse(created) as { id: string }).id}`
  await call('POST', `${url}/items`, sato, {
    date: '2026-12-02',
    category: 'lodging',
    amount: 120_000,
    memo: '出張の宿泊',
  })
  await call('POST', `${url}/submit`, sato)
  await call('POST', `${url}/approve`, suzuki)
  await call('POST', `${url}/approve`, takahashi)
  await call('GET', '/reports')
}

console.log('== メモリの版 ==')
await withServer(buildApp(), scenario)

console.log('\n== SQLite の版 ==')
using db = new DatabaseSync(':memory:')
await withServer(buildSqliteApp(db), scenario)
for (const table of ['reports', 'report_items', 'report_approvals']) {
  console.log(table, db.prepare(`SELECT * FROM ${table}`).all().length, '行')
}

const applicant: Actor = { userId: employeeId('sato'), role: 'applicant' }

function draft(id: string): ExpenseReport {
  const report = ExpenseReport.create(reportId(id), applicant.userId)
  for (const amount of [1200, 800]) {
    const item = ExpenseItem.create({
      date: '2026-12-01',
      category: 'transport',
      amount,
      memo: '',
    })
    if (item.ok) report.addItem(applicant, item.value)
  }
  return report
}

console.log('\n== 2件目の明細の書き込みで失敗させる ==')
{
  using broken = new DatabaseSync(':memory:')
  const reports = createSqliteReports(broken)
  broken.exec(`
    CREATE TRIGGER fail_second_item BEFORE INSERT ON report_items
    WHEN NEW.seq = 1 BEGIN SELECT RAISE(ABORT, 'disk full'); END
  `)
  await reports.save(draft('1')).catch((error: Error) => {
    console.log('save:', error.message)
  })
  for (const table of ['reports', 'report_items']) {
    const rows = broken.prepare(`SELECT * FROM ${table}`).all()
    console.log(table, rows.length, '行')
  }
}

console.log('\n== 同じ版を読んだ2つの保存 ==')
{
  using shared = new DatabaseSync(':memory:')
  const reports = createSqliteReports(shared)
  await reports.save(draft('1'))
  const first = (await reports.findById(reportId('1')))!
  const second = (await reports.findById(reportId('1')))!
  first.submit(applicant)
  second.submit(applicant)
  console.log('1つ目:', await reports.save(first))
  console.log('2つ目:', await reports.save(second))
}

console.log('\n== 窓口のメソッドと偽物の大きさ ==')
for (const [name, file, fake] of [
  ['本線', 'lean-fake.ts', createLeanFake()],
  ['全部足した版', 'bloated-fake.ts', createBloatedFake()],
] as const) {
  const path = new URL(`../too-many-queries/${file}`, import.meta.url)
  const lines = readFileSync(path, 'utf8').trimEnd().split('\n').length
  console.log(`${name}: ${Object.keys(fake).length} メソッド, 偽物 ${lines} 行`)
}
