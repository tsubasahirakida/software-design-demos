import type { DomainEvent } from '../model/events.js'
import type { ExpenseReport } from '../model/expense-report.js'
import type { EmployeeId, ReportId } from '../model/ids.js'
import type { Result } from '../model/result.js'

// 申請の集約を出し入れする窓口。テーブルではなく、集約ルートごとに1つ
export interface ReportRepository {
  // 保存する前に ID を決められるようにする
  nextId(): Promise<ReportId>
  findById(id: ReportId): Promise<ExpenseReport | undefined>
  findAll(): Promise<ExpenseReport[]>
  findByApplicant(applicantId: EmployeeId): Promise<ExpenseReport[]>
  // 読み込んだあとに、ほかの操作が保存していたら conflict。
  // alongside は、保存と同じトランザクションで実行する
  save(
    report: ExpenseReport,
    alongside?: () => void,
  ): Promise<Result<void, 'conflict'>>
}

// 組織のコンテキストへの窓口。経費申請の言葉で聞く
export interface SupervisorDirectory {
  supervisorOf(applicantId: EmployeeId): Promise<EmployeeId | undefined>
}

// 保存と一緒に書き残すもの
export interface Journal {
  // この知らせは、もう処理したか
  seen(eventId: string): boolean
  // 起きた出来事と、処理した知らせの ID を残す。save の alongside で呼ぶ
  record(events: readonly DomainEvent[], handled?: string): void
}

export type Clock = () => Date
