import { Hono } from 'hono'

type Status =
  | 'draft'
  | 'submitted'
  | 'awaiting_accounting'
  | 'approved'
  | 'rejected'
  | 'paid'
type Category = 'transport' | 'lodging' | 'meeting' | 'other'

type ExpenseItem = {
  date: string
  category: Category
  amount: number
  memo: string
}

type ExpenseReport = {
  id: string
  applicantId: string
  status: Status
  items: ExpenseItem[]
}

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

// 合計がこの金額以上なら、経理の承認も必要
const ACCOUNTING_APPROVAL_THRESHOLD = 100_000

// 検証、ルール、保存、通知を、すべてハンドラの中に書いている
export function createApp() {
  const reports = new Map<string, ExpenseReport>()
  const app = new Hono()

  // 下書きを作る
  app.post('/reports', (c) => {
    const userId = c.req.header('x-user-id')
    if (!userId) return c.json({ error: 'x-user-id がありません' }, 401)

    const id = String(reports.size + 1)
    reports.set(id, { id, applicantId: userId, status: 'draft', items: [] })
    return c.json({ id }, 201)
  })

  // 明細を足す
  app.post('/reports/:id/items', async (c) => {
    const userId = c.req.header('x-user-id')
    if (!userId) return c.json({ error: 'x-user-id がありません' }, 401)
    const report = reports.get(c.req.param('id'))
    if (!report) return c.json({ error: '申請がありません' }, 404)
    if (report.applicantId !== userId) {
      return c.json({ error: '自分の申請ではありません' }, 403)
    }
    if (report.status !== 'draft') {
      return c.json({ error: '明細を変えられるのは下書きだけです' }, 409)
    }

    const body: unknown = await c.req.json().catch(() => null)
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
      !Number.isInteger(body.amount) ||
      body.amount < 1 ||
      typeof body.memo !== 'string'
    ) {
      return c.json({ error: '明細の形が正しくありません' }, 400)
    }

    report.items.push({
      date: body.date,
      category: body.category as Category,
      amount: body.amount,
      memo: body.memo,
    })
    return c.json({ count: report.items.length }, 201)
  })

  // 提出する
  app.post('/reports/:id/submit', (c) => {
    const userId = c.req.header('x-user-id')
    if (!userId) return c.json({ error: 'x-user-id がありません' }, 401)
    const report = reports.get(c.req.param('id'))
    if (!report) return c.json({ error: '申請がありません' }, 404)
    if (report.applicantId !== userId) {
      return c.json({ error: '自分の申請ではありません' }, 403)
    }
    if (report.status !== 'draft') {
      return c.json({ error: '提出できるのは下書きだけです' }, 409)
    }
    if (report.items.length === 0) {
      return c.json({ error: '明細がない申請は提出できません' }, 409)
    }

    report.status = 'submitted'
    console.log(`[通知] 上長へ: 申請 ${report.id} が提出されました`)
    return c.json({ status: report.status })
  })

  // 承認する
  app.post('/reports/:id/approve', (c) => {
    const userId = c.req.header('x-user-id')
    if (!userId) return c.json({ error: 'x-user-id がありません' }, 401)
    const report = reports.get(c.req.param('id'))
    if (!report) return c.json({ error: '申請がありません' }, 404)
    if (
      report.status !== 'submitted' &&
      report.status !== 'awaiting_accounting'
    ) {
      return c.json({ error: '承認できるのは承認待ちの申請だけです' }, 409)
    }
    const role = report.status === 'submitted' ? 'manager' : 'accounting'
    if (c.req.header('x-role') !== role) {
      return c.json({ error: 'この段階の承認はできません' }, 403)
    }
    if (report.applicantId === userId) {
      return c.json({ error: '自分の申請は承認できません' }, 403)
    }

    const total = report.items.reduce((sum, item) => sum + item.amount, 0)
    if (
      report.status === 'submitted' &&
      total >= ACCOUNTING_APPROVAL_THRESHOLD
    ) {
      report.status = 'awaiting_accounting'
      console.log(`[通知] 経理へ: 申請 ${report.id} の承認をお願いします`)
    } else {
      report.status = 'approved'
      console.log(
        `[通知] ${report.applicantId} さんへ: 申請 ${report.id} が承認されました`,
      )
    }
    return c.json({ status: report.status })
  })

  // 差し戻す
  app.post('/reports/:id/reject', async (c) => {
    const userId = c.req.header('x-user-id')
    if (!userId) return c.json({ error: 'x-user-id がありません' }, 401)
    const report = reports.get(c.req.param('id'))
    if (!report) return c.json({ error: '申請がありません' }, 404)
    if (
      report.status !== 'submitted' &&
      report.status !== 'awaiting_accounting'
    ) {
      return c.json({ error: '差し戻しできるのは承認待ちの申請だけです' }, 409)
    }
    const role = report.status === 'submitted' ? 'manager' : 'accounting'
    if (c.req.header('x-role') !== role) {
      return c.json({ error: 'この段階の差し戻しはできません' }, 403)
    }
    if (report.applicantId === userId) {
      return c.json({ error: '自分の申請は差し戻しできません' }, 403)
    }

    const body: unknown = await c.req.json().catch(() => null)
    if (
      typeof body !== 'object' ||
      body === null ||
      !('reason' in body) ||
      typeof body.reason !== 'string' ||
      body.reason === ''
    ) {
      return c.json({ error: '差し戻しの理由が必要です' }, 400)
    }

    report.status = 'rejected'
    console.log(
      `[通知] ${report.applicantId} さんへ: 申請 ${report.id} が差し戻されました（${body.reason}）`,
    )
    return c.json({ status: report.status })
  })

  // 差し戻された申請を下書きに戻す
  app.post('/reports/:id/reopen', (c) => {
    const userId = c.req.header('x-user-id')
    if (!userId) return c.json({ error: 'x-user-id がありません' }, 401)
    const report = reports.get(c.req.param('id'))
    if (!report) return c.json({ error: '申請がありません' }, 404)
    if (report.applicantId !== userId) {
      return c.json({ error: '自分の申請ではありません' }, 403)
    }
    if (report.status !== 'rejected') {
      return c.json({ error: '下書きに戻せるのは差し戻しだけです' }, 409)
    }

    report.status = 'draft'
    return c.json({ status: report.status })
  })

  // 支払う
  app.post('/reports/:id/pay', (c) => {
    const userId = c.req.header('x-user-id')
    if (!userId) return c.json({ error: 'x-user-id がありません' }, 401)
    const report = reports.get(c.req.param('id'))
    if (!report) return c.json({ error: '申請がありません' }, 404)
    if (c.req.header('x-role') !== 'accounting') {
      return c.json({ error: '支払えるのは経理だけです' }, 403)
    }
    if (report.status !== 'approved') {
      return c.json({ error: '支払えるのは承認済みだけです' }, 409)
    }

    report.status = 'paid'
    console.log(
      `[通知] ${report.applicantId} さんへ: 申請 ${report.id} が支払われました`,
    )
    return c.json({ status: report.status })
  })

  // 一覧を見る
  app.get('/reports', (c) => {
    const list = [...reports.values()].map((report) => ({
      id: report.id,
      applicantId: report.applicantId,
      status: STATUS_LABELS[report.status],
      total: report.items.reduce((sum, item) => sum + item.amount, 0),
    }))
    return c.json(list)
  })

  return app
}
