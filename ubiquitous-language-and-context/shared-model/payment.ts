import type { Employee } from './employee.js'
import type { Report } from './expense.js'

export type Transfer = {
  account: string
  amount: number
  costCenter: string // 費用を計上する部署
}

export function createTransfer(report: Report, applicant: Employee): Transfer {
  return {
    account: applicant.bankAccount,
    amount: report.total,
    costCenter: applicant.departmentId,
  }
}
