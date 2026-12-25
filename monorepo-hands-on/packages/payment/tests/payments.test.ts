import { DatabaseSync } from 'node:sqlite'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createPayments } from '../src/payments.js'

let db: DatabaseSync

beforeEach(() => {
  db = new DatabaseSync(':memory:')
})
afterEach(() => db.close())

const event = {
  type: 'expense.report_approved',
  version: 1,
  eventId: '1/1/ReportApproved',
  reportId: '1',
  applicantId: 'sato',
  amountYen: 1200,
} as const

describe('出来事を受ける', () => {
  it('同じ出来事が2回届いても、支払いは1つ', () => {
    const payments = createPayments(db, () => Promise.resolve())
    payments.onReportApproved(event)
    payments.onReportApproved(event)
    expect(payments.list()).toHaveLength(1)
  })

  it('支払ったあとに同じ出来事が届いても、completed のまま', async () => {
    const payments = createPayments(db, () => Promise.resolve())
    payments.onReportApproved(event)
    await payments.pay(event.reportId, 'accounting')
    payments.onReportApproved(event)
    expect(payments.list()).toMatchObject([{ status: 'completed' }])
  })
})
