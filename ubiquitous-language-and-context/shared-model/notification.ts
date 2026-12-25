import type { Employee } from './employee.js'
import type { Report } from './expense.js'

export function approvalMail(report: Report, applicant: Employee) {
  return { to: applicant.email, body: `申請 ${report.id} が承認されました` }
}
