import { Hono, type Context } from 'hono'
import type {
  Actor,
  Category,
  ExpenseItem,
  Failure,
  ReportService,
  Status,
} from '../application/report-service.js'

const CATEGORIES: readonly string[] = [
  'transport',
  'lodging',
  'meeting',
  'other',
]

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
  Failure,
  { status: 400 | 403 | 404 | 409; message: string }
> = {
  not_found: { status: 404, message: '申請がありません' },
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
  pay_not_accounting: { status: 403, message: '支払えるのは経理だけです' },
  pay_only_approved: { status: 409, message: '支払えるのは承認済みだけです' },
}

function actorOf(c: Context): Actor | undefined {
  const userId = c.req.header('x-user-id')
  if (!userId) return undefined
  const role = c.req.header('x-role')
  return {
    userId,
    role: role === 'manager' || role === 'accounting' ? role : 'applicant',
  }
}

const unauthorized = (c: Context) =>
  c.json({ error: 'x-user-id がありません' }, 401)

const failure = (c: Context, error: Failure) =>
  c.json({ error: ERRORS[error].message }, ERRORS[error].status)

// 形の検査だけをする。金額が1円以上かどうかは、ドメイン層が確かめる
function parseItem(body: unknown): ExpenseItem | undefined {
  if (
    typeof body !== 'object' ||
    body === null ||
    !('date' in body) ||
    !('category' in body) ||
    !('amount' in body) ||
    !('memo' in body) ||
    typeof body.date !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(body.date) ||
    typeof body.category !== 'string' ||
    !CATEGORIES.includes(body.category) ||
    typeof body.amount !== 'number' ||
    typeof body.memo !== 'string'
  ) {
    return undefined
  }
  return {
    date: body.date,
    category: body.category as Category,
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
export function createApp(service: ReportService) {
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
    const result = await service.addItem(c.req.param('id'), actor, item)
    return result.ok ? c.json(result.value, 201) : failure(c, result.error)
  })

  app.post('/reports/:id/submit', async (c) => {
    const actor = actorOf(c)
    if (!actor) return unauthorized(c)
    const result = await service.submit(c.req.param('id'), actor)
    return result.ok ? c.json(result.value) : failure(c, result.error)
  })

  app.post('/reports/:id/approve', async (c) => {
    const actor = actorOf(c)
    if (!actor) return unauthorized(c)
    const result = await service.approve(c.req.param('id'), actor)
    return result.ok ? c.json(result.value) : failure(c, result.error)
  })

  app.post('/reports/:id/reject', async (c) => {
    const actor = actorOf(c)
    if (!actor) return unauthorized(c)
    const reason = reasonOf(await c.req.json().catch(() => null))
    const result = await service.reject(c.req.param('id'), actor, reason)
    return result.ok ? c.json(result.value) : failure(c, result.error)
  })

  app.post('/reports/:id/reopen', async (c) => {
    const actor = actorOf(c)
    if (!actor) return unauthorized(c)
    const result = await service.reopen(c.req.param('id'), actor)
    return result.ok ? c.json(result.value) : failure(c, result.error)
  })

  app.post('/reports/:id/pay', async (c) => {
    const actor = actorOf(c)
    if (!actor) return unauthorized(c)
    const result = await service.pay(c.req.param('id'), actor)
    return result.ok ? c.json(result.value) : failure(c, result.error)
  })

  app.get('/reports', async (c) =>
    c.json(
      (await service.list()).map((report) => ({
        ...report,
        status: STATUS_LABELS[report.status],
      })),
    ),
  )

  return app
}
