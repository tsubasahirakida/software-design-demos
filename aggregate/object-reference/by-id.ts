// 申請は社員の ID だけを持つ
import { createEmployees } from './organization.js'

type Report = { id: string; applicantId: string; memo: string }

export function memoChangedById() {
  const employees = createEmployees()
  const report: Report = { id: '1', applicantId: 'sato', memo: '' }

  employees.save({ ...employees.find('sato'), manager: 'tanaka' })

  report.memo = '領収書を添付しました'
  const reports = new Map<string, Report>()
  reports.set(report.id, report) // 保存されるのは申請だけ

  return employees.find('sato').manager
}
