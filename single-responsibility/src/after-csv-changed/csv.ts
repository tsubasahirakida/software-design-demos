// 月次集計の CSV の行（月次集計の担当が決める）
import { totalOf, type ExpenseReport } from './report.js'

export function csvRow(report: ExpenseReport): string {
  // 千円単位に丸めるのは、CSV だけの都合
  const total = Math.round(totalOf(report) / 1000) * 1000
  return [report.id, report.applicantId, report.items.length, total].join(',')
}
