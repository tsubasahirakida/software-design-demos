import { DatabaseSync } from 'node:sqlite'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { foreignTables } from '../checks/table-owners.js'
import { compose } from '../src/compose.js'

let db: DatabaseSync

beforeEach(() => {
  db = new DatabaseSync(':memory:')
})
afterEach(() => db.close())

describe('モジュールの境界', () => {
  it('どのモジュールの SQL も、自分のテーブルしか触らない', () => {
    expect(foreignTables('../../packages')).toEqual([])
  })

  it('テーブル名には、持ち主のモジュール名が付いている', () => {
    compose(db, () => {})
    const names = db
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table'")
      .all()
      .map((row) => String(row.name))
    expect(names.sort()).toEqual([
      'expense_report_approvals',
      'expense_report_items',
      'expense_reports',
      'organization_employees',
      'payment_payments',
      'payment_processed_events',
    ])
  })

  it('外へ渡る出来事は、公表された形だけ', async () => {
    const { expense } = compose(db, () => {})
    const received: object[] = []
    expense.onReportApproved((event) => {
      received.push(event)
    })
    const post = (path: string, user: string, role = '', body?: object) =>
      expense.routes.request(path, {
        method: 'POST',
        headers: { 'x-user-id': user, 'x-role': role },
        body: body ? JSON.stringify(body) : null,
      })
    const created = await post('/reports', 'sato')
    const { id } = (await created.json()) as { id: string }
    await post(`/reports/${id}/items`, 'sato', '', {
      date: '2026-12-01',
      category: 'other',
      amount: 1200,
      memo: '',
    })
    await post(`/reports/${id}/submit`, 'sato')
    await post(`/reports/${id}/approve`, 'suzuki', 'manager')

    expect(received).toEqual([
      {
        type: 'expense.report_approved',
        version: 1,
        eventId: `${id}/3/ReportApproved`,
        reportId: id,
        applicantId: 'sato',
        amountYen: 1200,
      },
    ])
  })
})
