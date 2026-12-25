import { DatabaseSync } from 'node:sqlite'
import type { Hono } from 'hono'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { compose } from '../src/compose.js'
import { reportId } from '../src/modules/expense/domain/model/ids.js'
import { createSqliteReports } from '../src/modules/expense/infrastructure/sqlite-reports.js'
import { createPayments } from '../src/modules/payment/payments.js'
import { at, draft, sato, suzuki } from './support.js'

let db: DatabaseSync

beforeEach(() => {
  db = new DatabaseSync(':memory:')
  vi.spyOn(console, 'log').mockImplementation(() => {})
})
afterEach(() => {
  db.close()
  vi.restoreAllMocks()
})

function post(
  app: Hono,
  path: string,
  user: string,
  role = '',
  body?: unknown,
) {
  return app.request(path, {
    method: 'POST',
    headers: { 'x-user-id': user, 'x-role': role },
    body: body === undefined ? null : JSON.stringify(body),
  })
}

async function approved(app: Hono): Promise<string> {
  const res = await post(app, '/reports', 'sato')
  const { id } = (await res.json()) as { id: string }
  await post(app, `/reports/${id}/items`, 'sato', '', {
    date: '2026-12-01',
    category: 'other',
    amount: 1200,
    memo: '',
  })
  await post(app, `/reports/${id}/submit`, 'sato')
  await post(app, `/reports/${id}/approve`, 'suzuki', 'manager')
  return id
}

describe('出来事を受ける', () => {
  it('承認して支払うと、申請が支払い済みになる', async () => {
    const { app, payment } = compose(db)
    const id = await approved(app)
    expect(payment.list()).toHaveLength(1)
    await post(app, `/reports/${id}/pay`, 'takahashi', 'accounting')
    const found = await createSqliteReports(db).findById(reportId(id))
    expect(found?.status).toBe('paid')
  })

  it('同じ出来事が2回届いても、支払いは1つ', () => {
    const payments = createPayments(db, () => Promise.resolve())
    const event = {
      type: 'expense.report_approved',
      version: 1,
      eventId: '1/1/ReportApproved',
      reportId: '1',
      applicantId: 'sato',
      amountYen: 1200,
    } as const
    payments.onReportApproved(event)
    payments.onReportApproved(event)
    expect(payments.list()).toHaveLength(1)
  })

  it('支払ったあとに同じ出来事が届いても、completed のまま', async () => {
    const payments = createPayments(db, () => Promise.resolve())
    const event = {
      type: 'expense.report_approved',
      version: 1,
      eventId: '1/1/ReportApproved',
      reportId: '1',
      applicantId: 'sato',
      amountYen: 1200,
    } as const
    payments.onReportApproved(event)
    await payments.pay(event.reportId, 'accounting')
    payments.onReportApproved(event)
    expect(payments.list()).toMatchObject([{ status: 'completed' }])
  })

  it('差し戻しの出来事は、あとから変えられない', () => {
    const report = draft(reportId('1'))
    const route = { supervisorId: suzuki.userId, needsAccounting: false }
    report.submit(sato, at)
    report.pullEvents()
    report.reject(suzuki, '領収書がない', route, at)
    const [event] = report.pullEvents()
    expect(event?.type).toBe('ReportRejected')
    expect(Object.isFrozen(event)).toBe(true)
  })
})
