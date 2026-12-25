import { DatabaseSync } from 'node:sqlite'
import { describe, expect, it } from 'vitest'
import { createExpenseStore as createV1 } from '../shared-db/expense-v1.js'
import { createExpenseStore as createV2 } from '../shared-db/expense-v2.js'
import { payableReports } from '../shared-db/payment.js'

const report = { id: 'r1', applicantId: 'sato', amountYen: 1200 }

// v2 は、v1 が作ったテーブルを変えてから使う
const versions = {
  v1: (db: DatabaseSync) => createV1(db),
  v2: (db: DatabaseSync) => {
    createV1(db)
    return createV2(db)
  },
}

describe.each(Object.entries(versions))('経費申請の保存 %s', (_, create) => {
  it('保存した申請を読める', () => {
    using db = new DatabaseSync(':memory:')
    const store = create(db)
    store.saveApproved(report)
    expect(store.find('r1')).toEqual(report)
  })
})

describe('経費申請のテーブルを直接読む支払い', () => {
  it('v1 では動く', () => {
    using db = new DatabaseSync(':memory:')
    versions.v1(db).saveApproved(report)
    expect(payableReports(db)).toHaveLength(1)
  })

  it('v2 にすると、実行したときに失敗する', () => {
    using db = new DatabaseSync(':memory:')
    versions.v2(db).saveApproved(report)
    expect(() => payableReports(db)).toThrow('no such column: applicant_id')
  })
})
