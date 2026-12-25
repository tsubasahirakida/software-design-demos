// 読む側の窓口。画面が欲しい形で返す。集約もリポジトリも出てこない
import type { Status } from '../domain/model/expense-report.js'

export type ReportSummary = {
  id: string
  applicantId: string
  status: Status
  total: number
}

export type PendingApproval = {
  id: string
  applicantName: string
  status: Status
  total: number
}

export type MonthlyTotal = {
  month: string
  applicantId: string
  category: string
  total: number
}

// 申請者の名前は経費申請の持ち物ではないので、聞く窓口を用意する
export type ApplicantNames = (
  applicantIds: readonly string[],
) => Promise<Map<string, string>>

export interface ReportQueries {
  list(): Promise<ReportSummary[]>
  pendingApprovals(): Promise<PendingApproval[]>
  monthlyTotals(): Promise<MonthlyTotal[]>
}
