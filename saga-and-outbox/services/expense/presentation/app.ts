import { Hono, type Context } from 'hono'
import type { ReportQueries } from '../application/report-queries.js'
import {
  employeeId,
  isCategory,
  reportId,
  type Actor,
  type ExpenseItemData,
  type ReportService,
  type ServiceFailure,
  type Status,
} from '../application/report-service.js'

const STATUS_LABELS: Record<Status, string> = {
  draft: '下書き',
  submitted: '提出済み',
  awaiting_accounting: '経理の承認待ち',
  approved: '承認済み',
  rejected: '差し戻し',
  paid: '支払い済み',
}

// ドメイン層の失敗を、HTTP のステータスと文言に変える
const ERRORS: Record<
  ServiceFailure,
  { status: 400 | 403 | 404 | 409; message: string }
> = {
  not_found: { status: 404, message: '申請がありません' },
  conflict: {
    status: 409,
    message: 'ほかの操作と重なりました。読み直してください',
  },
  not_applicant: { status: 403, message: '自分の申請ではありません' },
  items_only_draft: {
    status: 409,
    message: '明細を変えられるのは下書きだけです',
  },
  invalid_item: { status: 400, message: '明細の形が正しくありません' },
  submit_only_draft: { status: 409, message: '提出できるのは下書きだけです' },
  no_items: { status: 409, message: '明細がない申請は提出できません' },
  approve_not_pending: {
    status: 409,
    message: '承認できるのは承認待ちの申請だけです',
  },
  approve_wrong_role: { status: 403, message: 'この段階の承認はできません' },
  approve_own_report: { status: 403, message: '自分の申請は承認できません' },
  approve_not_supervisor: {
    status: 403,
    message: '承認できるのは申請者の上長だけです',
  },
  reject_not_supervisor: {
    status: 403,
    message: '差し戻しできるのは申請者の上長だけです',
  },
  monthly_limit: { status: 409, message: '月の上限を超えます' },
  reject_not_pending: {
    status: 409,
    message: '差し戻しできるのは承認待ちの申請だけです',
  },
  reject_wrong_role: {
    status: 403,
    message: 'この段階の差し戻しはできません',
  },
  reject_own_report: { status: 403, message: '自分の申請は差し戻しできません' },
  reason_required: { status: 400, message: '差し戻しの理由が必要です' },
  reopen_only_rejected: {
    status: 409,
    message: '下書きに戻せるのは差し戻しだけです',
  },
  pay_only_approved: { status: 409, message: '支払えるのは承認済みだけです' },
  revoke_only_approved: {
    status: 409,
    message: '取り消せるのは承認済みだけです',
  },
}

function actorOf(c: Context): Actor | undefined {
  const userId = c.req.header('x-user-id')
  if (!userId) return undefined
  const role = c.req.header('x-role')
  return {
    userId: employeeId(userId),
    role: role === 'manager' || role === 'accounting' ? role : 'applicant',
  }
}

const unauthorized = (c: Context) =>
  c.json({ error: 'x-user-id がありません' }, 401)

const failure = (c: Context, error: ServiceFailure) =>
  c.json({ error: ERRORS[error].message }, ERRORS[error].status)

// 型の検査だけをする。日付の形や金額が1円以上かは、値オブジェクトが確かめる
function parseItem(body: unknown): ExpenseItemData | undefined {
  if (
    typeof body !== 'object' ||
    body === null ||
    !('date' in body) ||
    !('category' in body) ||
    !('amount' in body) ||
    !('memo' in body) ||
    typeof body.date !== 'string' ||
    typeof body.category !== 'string' ||
    !isCategory(body.category) ||
    typeof body.amount !== 'number' ||
    typeof body.memo !== 'string'
  ) {
    return undefined
  }
  return {
    date: body.date,
    category: body.category,
    amount: body.amount,
    memo: body.memo,
  }
}

const reasonOf = (body: unknown): string =>
  typeof body === 'object' &&
  body !== null &&
  'reason' in body &&
  typeof body.reason === 'string'
    ? body.reason
    : ''

// 入力を読み、アプリケーションサービスを呼び、結果を応答に変える。それだけ
export function createApp(service: ReportService, queries: ReportQueries) {
  const app = new Hono()

  app.post('/reports', async (c) => {
    const actor = actorOf(c)
    if (!actor) return unauthorized(c)
    return c.json(await service.createDraft(actor), 201)
  })

  app.post('/reports/:id/items', async (c) => {
    const actor = actorOf(c)
    if (!actor) return unauthorized(c)
    const item = parseItem(await c.req.json().catch(() => null))
    const result = await service.addItem(
      reportId(c.req.param('id')),
      actor,
      item,
    )
    return result.ok ? c.json(result.value, 201) : failure(c, result.error)
  })

  app.post('/reports/:id/submit', async (c) => {
    const actor = actorOf(c)
    if (!actor) return unauthorized(c)
    const result = await service.submit(reportId(c.req.param('id')), actor)
    return result.ok ? c.json(result.value) : failure(c, result.error)
  })

  app.post('/reports/:id/approve', async (c) => {
    const actor = actorOf(c)
    if (!actor) return unauthorized(c)
    const result = await service.approve(reportId(c.req.param('id')), actor)
    return result.ok ? c.json(result.value) : failure(c, result.error)
  })

  app.post('/reports/:id/reject', async (c) => {
    const actor = actorOf(c)
    if (!actor) return unauthorized(c)
    const reason = reasonOf(await c.req.json().catch(() => null))
    const result = await service.reject(
      reportId(c.req.param('id')),
      actor,
      reason,
    )
    return result.ok ? c.json(result.value) : failure(c, result.error)
  })

  app.post('/reports/:id/reopen', async (c) => {
    const actor = actorOf(c)
    if (!actor) return unauthorized(c)
    const result = await service.reopen(reportId(c.req.param('id')), actor)
    return result.ok ? c.json(result.value) : failure(c, result.error)
  })

  // ここから下は読む側。サービスも集約も通らない
  const labeled = <T extends { status: Status }>(rows: T[]) =>
    rows.map((row) => ({ ...row, status: STATUS_LABELS[row.status] }))

  app.get('/reports', async (c) => c.json(labeled(await queries.list())))

  app.get('/reports/pending', async (c) =>
    c.json(labeled(await queries.pendingApprovals())),
  )

  app.get('/reports/monthly-totals', async (c) =>
    c.json(await queries.monthlyTotals()),
  )

  return app
}
