// Factory Method と Abstract Factory の両方の版が使う部品
import { err, ok, type Result } from './result.js'

export type Report = {
  id: string
  applicantId: string
  status: 'submitted' | 'approved'
}

export type ApprovalError = 'not_submitted' | 'own_report'

export function approveReport(
  report: Report,
  approverId: string,
): Result<Report, ApprovalError> {
  if (report.status !== 'submitted') return err('not_submitted')
  if (report.applicantId === approverId) return err('own_report')
  return ok({ ...report, status: 'approved' })
}

export interface Notifier {
  send(to: string, message: string): void
}

export interface ReportStore {
  save(report: Report): void
  find(id: string): Report | undefined
}

// 本番の代わり。実際のメール送信と DB は使わず、呼ばれたことを出力する
export const mailNotifier = (log: (line: string) => void): Notifier => ({
  send: (to, message) => log(`[メール] ${to} さんへ: ${message}`),
})

export const databaseStore = (log: (line: string) => void): ReportStore => {
  const rows = new Map<string, Report>()
  return {
    save: (report) => {
      log(`[DB] 申請 ${report.id} を ${report.status} で保存`)
      rows.set(report.id, report)
    },
    find: (id) => rows.get(id),
  }
}

// テスト用。送った内容と保存した内容を、手元に残す
export const recordingNotifier = (sent: string[]): Notifier => ({
  send: (to, message) => sent.push(`${to}: ${message}`),
})

export const memoryStore = (): ReportStore => {
  const rows = new Map<string, Report>()
  return {
    save: (report) => void rows.set(report.id, report),
    find: (id) => rows.get(id),
  }
}
