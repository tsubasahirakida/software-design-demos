import { describe, expect, it } from 'vitest'
import { createOrganization, hire } from '../organization/index.js'
import { createApproverDirectory } from './acl/organization-acl.js'
import { approve } from './approve.js'
import { pendingFor } from './pending.js'
import { reject } from './reject.js'
import type { Report } from './report.js'

const directory = createApproverDirectory(
  createOrganization([
    hire({ id: 'sato', name: '佐藤', departmentId: 'sales', rank: 1 }),
    hire({ id: 'suzuki', name: '鈴木', departmentId: 'sales', rank: 3 }),
  ]),
)
const report: Report = {
  id: '1',
  applicantId: 'sato',
  status: 'submitted',
  total: 1200,
}

describe('経費申請の承認と差し戻し', () => {
  it('提出済みの申請は、申請者の上長が承認できる', () => {
    const approver = directory.find('suzuki', 'sato')
    expect(approve(report, approver).ok).toBe(true)
  })

  it('上長は差し戻しもできる', () => {
    const approver = directory.find('suzuki', 'sato')
    expect(reject(report, approver).ok).toBe(true)
  })

  it('上長は、自分が承認できる申請の一覧を見られる', () => {
    expect(pendingFor([report], 'suzuki', directory)).toEqual([report])
  })

  it('上長でない人は承認できない', () => {
    const approver = directory.find('sato', 'sato')
    expect(approve(report, approver)).toEqual({
      ok: false,
      error: 'approve_not_manager',
    })
  })
})
