import { describe, expect, it } from 'vitest'
import * as changed from './after-changed/model.js'
import { requestApproval as requestChanged } from './after-changed/notify.js'
import { Department, Employee, ExpenseReport } from './after/model.js'
import { requestApproval as requestAfter } from './after/notify.js'
import { requestApproval as requestBefore } from './before/notify.js'

const manager = { id: 'suzuki', email: 'suzuki@example.com' }
const expected = [['suzuki@example.com', '申請 1 の承認をお願いします']]

describe('承認の依頼', () => {
  it('before', () => {
    const sent: string[][] = []
    const applicant = {
      id: 'sato',
      department: { name: '営業', manager },
    }
    requestBefore({ id: '1', applicant }, (to, text) => sent.push([to, text]))
    expect(sent).toEqual(expected)
  })

  it('after', () => {
    const sent: string[][] = []
    const report = new ExpenseReport('1', new Employee(new Department(manager)))
    requestAfter(report, (to, text) => sent.push([to, text]))
    expect(sent).toEqual(expected)
  })

  it('after（上長を複数にしたあと）は主担当に送る', () => {
    const sent: string[][] = []
    const second = { id: 'tanaka', email: 'tanaka@example.com' }
    const report = new changed.ExpenseReport(
      '1',
      new changed.Employee(new changed.Department(manager, second)),
    )
    requestChanged(report, (to, text) => sent.push([to, text]))
    expect(sent).toEqual(expected)
  })
})
