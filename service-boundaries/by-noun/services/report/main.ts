// 申請サービス。申請の本体（申請者と状態）だけを持つ
import { Hono } from 'hono'
import { createCaller } from '../../../platform/call.js'
import { listen } from '../../../platform/serve.js'

const call = createCaller('report')

type Status =
  'draft' | 'submitted' | 'awaiting_accounting' | 'approved' | 'rejected'

type Report = { id: string; applicantId: string; status: Status }

const LABELS: Record<Status, string> = {
  draft: '下書き',
  submitted: '提出済み',
  awaiting_accounting: '経理の承認待ち',
  approved: '承認済み',
  rejected: '差し戻し',
}

// 古い版のふりをする：経理の承認待ちを、まだ知らない
const known = Object.keys(LABELS).filter(
  (status) =>
    process.env.REPORT_WITHOUT_ACCOUNTING !== '1' ||
    status !== 'awaiting_accounting',
)

// 提出の確認と保存の間を広げる実験用
const delay = Number(process.env.DELAY_AFTER_COUNT_MS ?? 0)

const reports = new Map<string, Report>()
const app = new Hono()

app.post('/reports', (c) => {
  const applicantId = c.req.header('x-user-id')
  if (!applicantId) return c.json({ error: 'x-user-id がありません' }, 401)
  const id = String(reports.size + 1)
  reports.set(id, { id, applicantId, status: 'draft' })
  return c.json({ id }, 201)
})

app.get('/reports', (c) =>
  c.json(
    [...reports.values()].map((r) => ({ ...r, status: LABELS[r.status] })),
  ),
)

app.get('/reports/:id', (c) => {
  const report = reports.get(c.req.param('id'))
  return report ? c.json(report) : c.json({ error: '申請がありません' }, 404)
})

app.post('/reports/:id/submit', async (c) => {
  const report = reports.get(c.req.param('id'))
  if (!report) return c.json({ error: '申請がありません' }, 404)
  if (c.req.header('x-user-id') !== report.applicantId) {
    return c.json({ error: '自分の申請ではありません' }, 403)
  }
  if (report.status !== 'draft') {
    return c.json({ error: '提出できるのは下書きだけです' }, 409)
  }
  // 「明細がない申請は提出できない」を守るには、明細サービスに聞くしかない
  const summary = (await call(
    'item',
    'GET',
    `/reports/${report.id}/items/summary`,
  )) as { count: number }
  if (summary.count === 0) {
    return c.json({ error: '明細がない申請は提出できません' }, 409)
  }
  await new Promise((resolve) => setTimeout(resolve, delay))
  report.status = 'submitted'
  return c.json({ status: report.status })
})

// 承認サービスが状態を書き換える
app.put('/reports/:id/status', async (c) => {
  const report = reports.get(c.req.param('id'))
  if (!report) return c.json({ error: '申請がありません' }, 404)
  const { status } = await c.req.json<{ status: string }>()
  if (!known.includes(status)) {
    return c.json({ error: `知らない状態です: ${status}` }, 400)
  }
  report.status = status as Status
  return c.json({ status })
})

listen(app)
