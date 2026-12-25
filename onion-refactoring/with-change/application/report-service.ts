import {
  ExpenseReport,
  type Actor,
  type ExpenseItem,
  type Failure,
  type ReportChange,
  type Status,
} from '../domain/model/expense-report.js'
import { err, ok, type Result } from '../domain/model/result.js'
import type { Notifier, ReportRepository } from '../domain/services/ports.js'

export type {
  Actor,
  Category,
  ExpenseItem,
  Failure,
  Status,
} from '../domain/model/expense-report.js'

export type ReportSummary = {
  id: string
  applicantId: string
  status: Status
  total: number
}

export function createReportService(
  reports: ReportRepository,
  notifier: Notifier,
) {
  async function createDraft(actor: Actor): Promise<{ id: string }> {
    const report = ExpenseReport.create(await reports.nextId(), actor.userId)
    await reports.save(report)
    return { id: report.id }
  }

  async function addItem(
    id: string,
    actor: Actor,
    item: ExpenseItem | undefined,
  ): Promise<Result<{ count: number }, Failure>> {
    const report = await reports.findById(id)
    if (!report) return err('not_found')

    const result = report.addItem(actor, item)
    if (result.ok) await reports.save(report)
    return result
  }

  async function change(
    id: string,
    apply: (report: ExpenseReport) => Result<ReportChange, Failure>,
  ): Promise<Result<{ status: Status }, Failure>> {
    const report = await reports.findById(id)
    if (!report) return err('not_found')

    const result = apply(report)
    if (!result.ok) return result

    await reports.save(report)
    const { status, notice } = result.value
    if (notice) notifier.send(notice.to, notice.message)
    return ok({ status })
  }

  async function list(): Promise<ReportSummary[]> {
    return (await reports.findAll()).map((report) => ({
      id: report.id,
      applicantId: report.applicantId,
      status: report.status,
      total: report.total,
    }))
  }

  return {
    createDraft,
    addItem,
    submit: (id: string, actor: Actor) =>
      change(id, (report) => report.submit(actor)),
    approve: (id: string, actor: Actor) =>
      change(id, (report) => report.approve(actor)),
    reject: (id: string, actor: Actor, reason: string) =>
      change(id, (report) => report.reject(actor, reason)),
    reopen: (id: string, actor: Actor) =>
      change(id, (report) => report.reopen(actor)),
    pay: (id: string, actor: Actor) =>
      change(id, (report) => report.pay(actor)),
    list,
  }
}

export type ReportService = ReturnType<typeof createReportService>
