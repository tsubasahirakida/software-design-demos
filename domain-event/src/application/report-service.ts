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
import type { EmployeeId, ReportId } from '../domain/model/ids.js'
import { err, ok, type Result } from '../domain/model/result.js'
import { approvalRoute } from '../domain/services/approval-route.js'
import { checkMonthlyLimit } from '../domain/services/monthly-limit.js'
import type {
  Clock,
  EventPublisher,
  ReportRepository,
  SupervisorDirectory,
} from '../domain/services/ports.js'

export { isCategory } from '../domain/model/expense-item.js'
export type { ExpenseItemData } from '../domain/model/expense-item.js'
export type { Actor, Failure, Status } from '../domain/model/expense-report.js'
export { employeeId, reportId } from '../domain/model/ids.js'

export type ServiceFailure = Failure | 'monthly_limit' | 'conflict'

export type ReportSummary = {
  id: ReportId
  applicantId: EmployeeId
  status: Status
  total: number
}

type Apply = (
  report: ExpenseReport,
) => Promise<Result<ReportChange, ServiceFailure>>

export function createReportService(
  reports: ReportRepository,
  supervisors: SupervisorDirectory,
  events: EventPublisher,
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
  ): Promise<Result<{ status: Status }, ServiceFailure>> {
    const report = await reports.findById(id)
    if (!report) return err('not_found')

    const result = await apply(report)
    if (!result.ok) return result

    const saved = await reports.save(report)
    if (!saved.ok) return saved
    // 保存できた出来事だけを配る
    await events.publish(report.pullEvents())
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

  async function list(): Promise<ReportSummary[]> {
    return (await reports.findAll()).map((report) => ({
      id: report.id,
      applicantId: report.applicantId,
      status: report.status,
      total: report.total.yen,
    }))
  }

  return {
    createDraft,
    addItem,
    submit,
    approve,
    reject,
    reopen,
    markAsPaid,
    list,
  }
}

export type ReportService = ReturnType<typeof createReportService>
