import type { Notifier } from '../data/notifier.js'
import type { ReportStore } from '../data/report-store.js'
import {
  ExpenseReport,
  type ExpenseItem,
  type ReportSnapshot,
  type Status,
} from './expense-report.js'
import { err, ok, type Result } from './result.js'

export type { Category, ExpenseItem, Status } from './expense-report.js'

export type Actor = {
  userId: string
  role: 'applicant' | 'manager' | 'accounting'
}

export type Failure =
  | 'not_found'
  | 'not_applicant'
  | 'items_only_draft'
  | 'invalid_item'
  | 'submit_only_draft'
  | 'no_items'
  | 'approve_not_pending'
  | 'approve_wrong_role'
  | 'approve_own_report'
  | 'reject_not_pending'
  | 'reject_wrong_role'
  | 'reject_own_report'
  | 'reason_required'
  | 'reopen_only_rejected'
  | 'pay_not_accounting'
  | 'pay_only_approved'

export type ReportSummary = {
  id: string
  applicantId: string
  status: Status
  total: number
}

type Changed = Result<{ status: Status }, Failure>

// 合計がこの金額以上なら、経理の承認も必要
const ACCOUNTING_APPROVAL_THRESHOLD = 100_000

const totalOf = (report: Pick<ReportSnapshot, 'items'>): number =>
  report.items.reduce((sum, item) => sum + item.amount, 0)

// 操作ごとに1つの手続き。HTTP も、保存の中身も知らない
export function createReportService(
  store: ReportStore<ReportSnapshot>,
  notifier: Notifier,
) {
  function createDraft(actor: Actor): { id: string } {
    const id = store.nextId()
    store.save({ id, applicantId: actor.userId, status: 'draft', items: [] })
    return { id }
  }

  function addItem(
    id: string,
    actor: Actor,
    item: ExpenseItem | undefined,
  ): Result<{ count: number }, Failure> {
    const snapshot = store.findById(id)
    if (!snapshot) return err('not_found')
    const report = new ExpenseReport(snapshot)
    if (report.applicantId !== actor.userId) return err('not_applicant')
    if (report.status !== 'draft') return err('items_only_draft')
    if (!item || !Number.isInteger(item.amount) || item.amount < 1) {
      return err('invalid_item')
    }

    report.items.push(item)
    store.save(report.snapshot())
    return ok({ count: report.items.length })
  }

  function submit(id: string, actor: Actor): Changed {
    const snapshot = store.findById(id)
    if (!snapshot) return err('not_found')
    const report = new ExpenseReport(snapshot)
    if (report.applicantId !== actor.userId) return err('not_applicant')
    if (report.status !== 'draft') return err('submit_only_draft')
    if (report.items.length === 0) return err('no_items')

    report.status = 'submitted'
    store.save(report.snapshot())
    notifier.send('上長', `申請 ${report.id} が提出されました`)
    return ok({ status: report.status })
  }

  function approve(id: string, actor: Actor): Changed {
    const snapshot = store.findById(id)
    if (!snapshot) return err('not_found')
    const report = new ExpenseReport(snapshot)
    if (
      report.status !== 'submitted' &&
      report.status !== 'awaiting_accounting'
    ) {
      return err('approve_not_pending')
    }
    const role = report.status === 'submitted' ? 'manager' : 'accounting'
    if (actor.role !== role) return err('approve_wrong_role')
    if (report.applicantId === actor.userId) return err('approve_own_report')

    if (
      report.status === 'submitted' &&
      totalOf(report) >= ACCOUNTING_APPROVAL_THRESHOLD
    ) {
      report.status = 'awaiting_accounting'
      store.save(report.snapshot())
      notifier.send('経理', `申請 ${report.id} の承認をお願いします`)
    } else {
      report.status = 'approved'
      store.save(report.snapshot())
      notifier.send(
        `${report.applicantId} さん`,
        `申請 ${report.id} が承認されました`,
      )
    }
    return ok({ status: report.status })
  }

  function reject(id: string, actor: Actor, reason: string): Changed {
    const snapshot = store.findById(id)
    if (!snapshot) return err('not_found')
    const report = new ExpenseReport(snapshot)
    if (
      report.status !== 'submitted' &&
      report.status !== 'awaiting_accounting'
    ) {
      return err('reject_not_pending')
    }
    const role = report.status === 'submitted' ? 'manager' : 'accounting'
    if (actor.role !== role) return err('reject_wrong_role')
    if (report.applicantId === actor.userId) return err('reject_own_report')
    if (reason === '') return err('reason_required')

    report.status = 'rejected'
    store.save(report.snapshot())
    notifier.send(
      `${report.applicantId} さん`,
      `申請 ${report.id} が差し戻されました（${reason}）`,
    )
    return ok({ status: report.status })
  }

  function reopen(id: string, actor: Actor): Changed {
    const snapshot = store.findById(id)
    if (!snapshot) return err('not_found')
    const report = new ExpenseReport(snapshot)
    if (report.applicantId !== actor.userId) return err('not_applicant')
    if (report.status !== 'rejected') return err('reopen_only_rejected')

    report.status = 'draft'
    store.save(report.snapshot())
    return ok({ status: report.status })
  }

  function pay(id: string, actor: Actor): Changed {
    const snapshot = store.findById(id)
    if (!snapshot) return err('not_found')
    const report = new ExpenseReport(snapshot)
    if (actor.role !== 'accounting') return err('pay_not_accounting')
    if (report.status !== 'approved') return err('pay_only_approved')

    report.status = 'paid'
    store.save(report.snapshot())
    notifier.send(
      `${report.applicantId} さん`,
      `申請 ${report.id} が支払われました`,
    )
    return ok({ status: report.status })
  }

  function list(): ReportSummary[] {
    return store.findAll().map((report) => ({
      id: report.id,
      applicantId: report.applicantId,
      status: report.status,
      total: totalOf(report),
    }))
  }

  return { createDraft, addItem, submit, approve, reject, reopen, pay, list }
}

export type ReportService = ReturnType<typeof createReportService>
