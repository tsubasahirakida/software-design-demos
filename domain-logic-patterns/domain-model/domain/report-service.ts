import type { Notifier } from '../data/notifier.js'
import type { ReportStore } from '../data/report-store.js'
import {
  ExpenseReport,
  type Actor,
  type ExpenseItem,
  type Failure,
  type ReportChange,
  type ReportSnapshot,
  type Status,
} from './expense-report.js'
import { err, ok, type Result } from './result.js'

export type {
  Actor,
  Category,
  ExpenseItem,
  Failure,
  Status,
} from './expense-report.js'

type Changed = Result<{ status: Status }, Failure>

export function createReportService(
  store: ReportStore<ReportSnapshot>,
  notifier: Notifier,
) {
  function createDraft(actor: Actor): { id: string } {
    const id = store.nextId()
    store.save(ExpenseReport.create(id, actor.userId).snapshot())
    return { id }
  }

  function change<T>(
    id: string,
    apply: (report: ExpenseReport) => Result<T, Failure>,
  ): Result<T, Failure> {
    const snapshot = store.findById(id)
    if (!snapshot) return err('not_found')

    const report = ExpenseReport.reconstruct(snapshot)
    const result = apply(report)
    if (result.ok) store.save(report.snapshot())
    return result
  }

  function transition(
    id: string,
    apply: (report: ExpenseReport) => Result<ReportChange, Failure>,
  ): Changed {
    const result = change(id, apply)
    if (!result.ok) return result

    const { status, notice } = result.value
    if (notice) notifier.send(notice.to, notice.message)
    return ok({ status })
  }

  function addItem(
    id: string,
    actor: Actor,
    item: ExpenseItem | undefined,
  ): Result<{ count: number }, Failure> {
    return change(id, (report) => report.addItem(actor, item))
  }

  return {
    createDraft,
    addItem,
    submit: (id: string, actor: Actor) =>
      transition(id, (report) => report.submit(actor)),
    approve: (id: string, actor: Actor) =>
      transition(id, (report) => report.approve(actor)),
    reject: (id: string, actor: Actor, reason: string) =>
      transition(id, (report) => report.reject(actor, reason)),
    reopen: (id: string, actor: Actor) =>
      transition(id, (report) => report.reopen(actor)),
    pay: (id: string, actor: Actor) =>
      transition(id, (report) => report.pay(actor)),
    // 一覧は保存したデータから直接作る。申請の状態は変えない
    list: () =>
      store.findAll().map(({ id, applicantId, state, items }) => ({
        id,
        applicantId,
        status: state.status,
        total: items.reduce((sum, item) => sum + item.amount, 0),
      })),
  }
}

export type ReportService = ReturnType<typeof createReportService>
