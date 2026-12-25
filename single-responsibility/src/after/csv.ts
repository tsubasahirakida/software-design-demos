// 月次集計の CSV の行（月次集計の担当が決める）
import { totalOf, type ExpenseReport } from './report.js'

export function csvRow(report: ExpenseReport): string {
  return [report.id, report.applicantId, totalOf(report)].join(',')
}
