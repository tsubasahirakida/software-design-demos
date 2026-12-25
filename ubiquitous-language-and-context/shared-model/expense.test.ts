import { describe, expect, it } from 'vitest'
import { approve, type Report } from './expense.js'
import { hire } from './organization.js'

const sato = hire({ id: 'sato', name: '佐藤', departmentId: 'sales', rank: 1 })
const suzuki = hire({
  id: 'suzuki',
  name: '鈴木',
  departmentId: 'sales',
  rank: 3,
})
const submitted: Report = {
  id: '1',
  applicantId: 'sato',
  status: 'submitted',
  total: 1200,
}

describe('経費申請の承認', () => {
  it('提出済みの申請は、申請者の上長が承認できる', () => {
    expect(approve(submitted, sato, suzuki)).toMatchObject({
      ok: true,
      value: { status: 'approved' },
    })
  })

  it('上長でない人は承認できない', () => {
    expect(approve(submitted, sato, sato)).toEqual({
      ok: false,
      error: 'approve_not_manager',
    })
  })

  it('自分の申請は承認できない', () => {
    const own: Report = { ...submitted, applicantId: 'suzuki' }
    expect(approve(own, suzuki, suzuki)).toEqual({
      ok: false,
      error: 'approve_own_report',
    })
  })

  it('承認済みの申請は、もう一度承認できない', () => {
    const approved: Report = { ...submitted, status: 'approved' }
    expect(approve(approved, sato, suzuki)).toEqual({
      ok: false,
      error: 'approve_not_submitted',
    })
  })
})
