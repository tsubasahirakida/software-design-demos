import { expect, it } from 'vitest'
import {
  noticeFromReport,
  noticeFromRow,
  toExpenseReport,
  type ReportRow,
} from '../row-objects/notice.js'

const broken: ReportRow = {
  id: '1',
  applicant_id: 'sato',
  status: 'rejected',
  rejection_reason: null,
}

it('行をそのまま読むと、理由が NULL の行も文章になる', () => {
  expect(noticeFromRow(broken)).toBe('申請 1 が差し戻されました（null）')
})

it('詰め替えを挟むと、理由が NULL の行はそこで止まる', () => {
  expect(() => toExpenseReport(broken, [])).toThrow(
    '申請 1 の差し戻し理由がありません',
  )
})

it('詰め替えた申請からは、同じ通知の文章を作れる', () => {
  const row = { ...broken, rejection_reason: '領収書なし' }
  expect(noticeFromReport(toExpenseReport(row, []))).toBe(noticeFromRow(row))
})
