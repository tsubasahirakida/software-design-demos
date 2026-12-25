import { serve } from '@hono/node-server'
import type { Hono } from 'hono'
import { readFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { daysToApprove } from '../event-sourced/days-to-approve.js'
import type { ReportEvent } from '../event-sourced/events.js'
import { approve, netTotal, restore, submit } from '../event-sourced/report.js'
import { createEventStore } from '../event-sourced/store.js'
import { createReportList } from '../projection/report-list.js'
import { wireDelayed } from '../projection/wire.js'
import { monthlyTotals } from '../single-model/monthly-totals.js'
import { compose } from '../src/compose.js'
import { ExpenseItem } from '../src/domain/model/expense-item.js'
import { ExpenseReport } from '../src/domain/model/expense-report.js'
import { employeeId } from '../src/domain/model/ids.js'
import { selectMonthlyTotals } from '../src/infrastructure/monthly-totals-sql.js'
import { createSqliteReports } from '../src/infrastructure/sqlite-reports.js'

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

console.log('== 読む側を分けた HTTP ==')
{
  using db = new DatabaseSync(':memory:')
  const { app } = compose(db)
  db.exec("INSERT INTO applicants VALUES ('sato', '佐藤')")
  await withServer(app, async (call) => {
    for (const amount of [1200, 3000]) {
      const created = await call('POST', '/reports', sato)
      const url = `/reports/${(JSON.parse(created) as { id: string }).id}`
      await call('POST', `${url}/items`, sato, {
        date: '2026-12-02',
        category: 'transport',
        amount,
        memo: '',
      })
      await call('POST', `${url}/submit`, sato)
      if (amount === 1200) await call('POST', `${url}/approve`, suzuki)
    }
    await call('GET', '/reports/pending')
    await call('GET', '/reports/monthly-totals')
  })
}

console.log('\n== 集計：集約を全部組み立てる版と、SQL の版 ==')
{
  using db = new DatabaseSync(':memory:')
  const reports = createSqliteReports(db)
  const applicant = {
    userId: employeeId('sato'),
    role: 'applicant',
  } as const
  const manager = { userId: employeeId('suzuki'), role: 'manager' } as const
  const route = { supervisorId: manager.userId, needsAccounting: false }
  const at = '2026-12-25T00:00:00.000Z'
  const categories = ['transport', 'lodging', 'meeting'] as const

  for (let n = 0; n < 3000; n++) {
    const report = ExpenseReport.create(
      await reports.nextId(),
      applicant.userId,
    )
    for (const category of categories) {
      const item = ExpenseItem.create({
        date: `2026-${String((n % 12) + 1).padStart(2, '0')}-01`,
        category,
        amount: 1000,
        memo: '',
      })
      if (item.ok) report.addItem(applicant, item.value)
    }
    report.submit(applicant, at)
    report.approve(manager, route, at)
    await reports.save(report)
  }

  // アプリに届いた行と、発行した問い合わせを数える
  let queries = 0
  let rows = 0
  const counted = {
    exec: (sql: string) => db.exec(sql),
    prepare(sql: string) {
      const statement = db.prepare(sql)
      return {
        all(...params: string[]) {
          const found = statement.all(...params)
          queries++
          rows += found.length
          return found
        },
        get(...params: string[]) {
          const found = statement.get(...params)
          queries++
          if (found) rows++
          return found
        },
        run: (...params: string[]) => statement.run(...params),
      }
    },
  } as unknown as DatabaseSync

  async function measure<T>(name: string, run: () => T | Promise<T>) {
    queries = 0
    rows = 0
    const start = performance.now()
    const result = await run()
    const ms = (performance.now() - start).toFixed(0)
    console.log(`${name}: 問い合わせ ${queries} 回, ${rows} 行, ${ms} ms`)
    return JSON.stringify(result)
  }

  const slow = createSqliteReports(counted)
  const a = await measure('集約', () => monthlyTotals(slow))
  const b = await measure('SQL ', () => selectMonthlyTotals(counted))
  console.log('結果は同じ:', a === b)

  for (const file of [
    'single-model/monthly-totals.ts',
    'src/infrastructure/monthly-totals-sql.ts',
  ]) {
    const url = new URL(`../${file}`, import.meta.url)
    const lines = readFileSync(url, 'utf8')
      .split('\n')
      .filter((line) => line.trim() !== '' && !line.trim().startsWith('//'))
    console.log(`${file}: ${lines.length} 行（空行とコメントを除く）`)
  }
}

console.log('\n== 出来事で作る一覧 ==')
{
  using db = new DatabaseSync(':memory:')
  const { service, events } = compose(db, { send: () => {} })
  const list = createReportList(db)
  const flush = wireDelayed(events, list)
  const applicant = {
    userId: employeeId('sato'),
    role: 'applicant',
  } as const
  const manager = { userId: employeeId('suzuki'), role: 'manager' } as const

  const { id } = await service.createDraft(applicant)
  await service.addItem(id, applicant, {
    date: '2026-12-02',
    category: 'other',
    amount: 1200,
    memo: '',
  })
  await service.submit(id, applicant)
  flush()
  await service.approve(id, manager)
  const written = db.prepare('SELECT status FROM reports').get()
  console.log('書く側の状態:', written?.status)
  console.log('配る前の一覧:', list.rows()[0]?.status)
  flush()
  console.log('配った後の一覧:', list.rows()[0]?.status)

  list.clear()
  console.log('消した直後の件数:', list.rows().length)
  list.rebuildFromState()
  const row = list.rows()[0]
  console.log('今の状態から作り直す:', {
    status: row?.status,
    submitted_at: row?.submitted_at,
    approved_at: row?.approved_at,
  })
}

console.log('\n== イベントソーシング ==')
{
  using db = new DatabaseSync(':memory:')
  const store = createEventStore(db)
  const created: ReportEvent[] = [
    { type: 'ReportCreated', at: '2026-12-01T00:00:00Z', applicantId: 'sato' },
    {
      type: 'ItemAdded',
      at: '2026-12-01T00:00:00Z',
      category: 'lodging',
      amount: 11_000,
      taxRate: 10,
    },
  ]
  store.append('1', 0, created)

  const submitted = submit(restore(store.load('1')), '2026-12-02T00:00:00Z')
  if (typeof submitted !== 'string') store.append('1', 2, submitted)
  const approved = approve(
    restore(store.load('1')),
    'suzuki',
    '2026-12-05T00:00:00Z',
  )
  if (typeof approved !== 'string') store.append('1', 3, approved)

  for (const event of store.load('1')) console.log(event.type)
  console.log('復元した状態:', restore(store.load('1')).status)
  console.log('2件目まで:', restore(store.load('1').slice(0, 2)).status)
  console.log('承認までの日数:', daysToApprove(store.loadAll()))

  // taxRate がなかったころに書かれた行
  db.exec(`
    INSERT INTO events VALUES ('old', 1, 'ItemAdded',
      '{"type":"ItemAdded","at":"2026-01-01T00:00:00Z",' ||
      '"category":"other","amount":1100}')
  `)
  const stored = db
    .prepare("SELECT data FROM events WHERE stream_id = 'old'")
    .get()
  const raw = JSON.parse(String(stored?.data)) as ReportEvent
  console.log('補わずに税抜き合計:', netTotal(restore([raw])))
  console.log('補って税抜き合計:', netTotal(restore(store.load('old'))))
}
