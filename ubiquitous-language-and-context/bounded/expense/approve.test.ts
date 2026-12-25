import { describe, expect, it } from 'vitest'
import type { Approver } from './applicant.js'
import { approve, type Report } from './approve.js'

const supervisor: Approver = {
  employeeId: 'suzuki',
  supervisesApplicant: true,
}
const other: Approver = { employeeId: 'tanaka', supervisesApplicant: false }
const submitted: Report = {
  id: '1',
  applicantId: 'sato',
  status: 'submitted',
  total: 1200,
}

describe('経費申請の承認', () => {
  it('提出済みの申請は、申請者の上長が承認できる', () => {
    expect(approve(submitted, supervisor)).toMatchObject({
      ok: true,
      value: { status: 'approved' },
    })
  })

  it('上長でない人は承認できない', () => {
    expect(approve(submitted, other)).toEqual({
      ok: false,
      error: 'approve_not_manager',
    })
  })

  it('自分の申請は承認できない', () => {
    const own: Report = { ...submitted, applicantId: 'suzuki' }
    expect(approve(own, supervisor)).toEqual({
      ok: false,
      error: 'approve_own_report',
    })
  })

  it('承認済みの申請は、もう一度承認できない', () => {
    const approved: Report = { ...submitted, status: 'approved' }
    expect(approve(approved, supervisor)).toEqual({
      ok: false,
      error: 'approve_not_submitted',
    })
  })
})
