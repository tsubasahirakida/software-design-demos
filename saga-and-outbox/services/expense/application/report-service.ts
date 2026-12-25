import {
  ExpenseItem,
  type ExpenseItemData,
} from '../domain/model/expense-item.js'
import {
  ExpenseReport,
  type Actor,
  type Failure,
  type ReportChange,
  type Status,
} from '../domain/model/expense-report.js'
import type { ReportId } from '../domain/model/ids.js'
import { err, ok, type Result } from '../domain/model/result.js'
import { approvalRoute } from '../domain/services/approval-route.js'
import { checkMonthlyLimit } from '../domain/services/monthly-limit.js'
import type {
  Clock,
  Journal,
  ReportRepository,
  SupervisorDirectory,
} from '../domain/services/ports.js'

export { isCategory } from '../domain/model/expense-item.js'
export type { ExpenseItemData } from '../domain/model/expense-item.js'
export type { Actor, Failure, Status } from '../domain/model/expense-report.js'
export { employeeId, reportId } from '../domain/model/ids.js'

export type ServiceFailure = Failure | 'monthly_limit' | 'conflict'

type Apply = (
  report: ExpenseReport,
) => Promise<Result<ReportChange, ServiceFailure>>

export function createReportService(
  reports: ReportRepository,
  supervisors: SupervisorDirectory,
  journal: Journal,
  clock: Clock,
) {
  const now = () => clock().toISOString()

  async function createDraft(actor: Actor): Promise<{ id: ReportId }> {
    const report = ExpenseReport.create(await reports.nextId(), actor.userId)
    const saved = await reports.save(report)
    if (!saved.ok) throw new Error(`申請の ID が重複しました: ${report.id}`)
    return { id: report.id }
  }

  async function addItem(
    id: ReportId,
    actor: Actor,
    input: ExpenseItemData | undefined,
  ): Promise<Result<{ count: number }, ServiceFailure>> {
    const report = await reports.findById(id)
    if (!report) return err('not_found')

    // 値オブジェクトにできない入力は、申請に渡さない
    const item = input && ExpenseItem.create(input)
    const result = report.addItem(actor, item?.ok ? item.value : undefined)
    if (!result.ok) return result

    const saved = await reports.save(report)
    return saved.ok ? result : saved
  }

  async function change(
    id: ReportId,
    apply: Apply,
    handled?: string,
  ): Promise<Result<{ status: Status }, ServiceFailure>> {
    const report = await reports.findById(id)
    if (!report) return err('not_found')

    const result = await apply(report)
    if (!result.ok) return result

    const events = report.pullEvents()
    // 状態の保存と、出来事の記録を、まとめて確定する
    const saved = await reports.save(report, () =>
      journal.record(events, handled),
    )
    if (!saved.ok) return saved
    return ok({ status: result.value.status })
  }

  // 経路を決めるのに要るものを集めて、ドメインサービスに渡す
  async function routeOf(report: ExpenseReport) {
    const supervisor = await supervisors.supervisorOf(report.applicantId)
    return approvalRoute(report, supervisor)
  }

  function submit(id: ReportId, actor: Actor) {
    return change(id, async (report) => {
      const result = report.submit(actor, now())
      if (!result.ok) return result
      const others = await reports.findByApplicant(report.applicantId)
      const limit = checkMonthlyLimit(report, others)
      return limit.ok ? result : limit
    })
  }

  function approve(id: ReportId, actor: Actor) {
    return change(id, async (report) =>
      report.approve(actor, await routeOf(report), now()),
    )
  }

  function reject(id: ReportId, actor: Actor, reason: string) {
    return change(id, async (report) =>
      report.reject(actor, reason, await routeOf(report), now()),
    )
  }

  function reopen(id: ReportId, actor: Actor) {
    return change(id, (report) => Promise.resolve(report.reopen(actor)))
  }

  // 支払いが済んだという知らせを受けて呼ぶ
  function markAsPaid(id: ReportId) {
    return change(id, (report) => Promise.resolve(report.markAsPaid(now())))
  }

  // 支払えなかったという知らせを受けて呼ぶ（補償）
  async function revokeApproval(id: ReportId, reason: string, eventId: string) {
    // 同じ知らせが2回届いても、取り消すのは1回
    if (journal.seen(eventId)) {
      const report = await reports.findById(id)
      return report ? ok({ status: report.status }) : err('not_found' as const)
    }
    return change(
      id,
      (report) => Promise.resolve(report.revokeApproval(reason, now())),
      eventId,
    )
  }

  return {
    createDraft,
    addItem,
    submit,
    approve,
    reject,
    reopen,
    markAsPaid,
    revokeApproval,
  }
}

export type ReportService = ReturnType<typeof createReportService>
