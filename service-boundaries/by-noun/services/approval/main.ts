// 承認サービス。承認と差し戻しの判断を持つ
import { Hono, type Context } from 'hono'
import { createCaller } from '../../../platform/call.js'
import { listen } from '../../../platform/serve.js'

const call = createCaller('approval')

type Report = { applicantId: string; status: string }

const ACCOUNTING_THRESHOLD = 100_000
const supervisors = new Map([['sato', 'suzuki']])

const app = new Hono()

// 申請と明細を取りに行って、この人が決めてよいかを確かめる
async function review(c: Context, id: string) {
  const report = (await call('report', 'GET', `/reports/${id}`)) as Report
  const user = c.req.header('x-user-id')
  const role = c.req.header('x-role')
  const reviewer =
    report.status === 'submitted'
      ? 'manager'
      : report.status === 'awaiting_accounting'
        ? 'accounting'
        : undefined
  if (!reviewer) {
    return { error: c.json({ error: '承認待ちの申請ではありません' }, 409) }
  }
  if (
    role !== reviewer ||
    user === report.applicantId ||
    (reviewer === 'manager' && supervisors.get(report.applicantId) !== user)
  ) {
    return { error: c.json({ error: 'この人は承認できません' }, 403) }
  }
  return { report }
}

const setStatus = (id: string, status: string) =>
  call('report', 'PUT', `/reports/${id}/status`, { status })

app.post('/reports/:id/approve', async (c) => {
  const id = c.req.param('id')
  const { report, error } = await review(c, id)
  if (error) return error
  // 合計は明細サービスが持っている
  const { totalYen } = (await call(
    'item',
    'GET',
    `/reports/${id}/items/summary`,
  )) as { totalYen: number }
  const next =
    report.status === 'submitted' && totalYen >= ACCOUNTING_THRESHOLD
      ? 'awaiting_accounting'
      : 'approved'
  await setStatus(id, next)
  return c.json({ status: next })
})

app.post('/reports/:id/reject', async (c) => {
  const id = c.req.param('id')
  const { error } = await review(c, id)
  if (error) return error
  const { reason } = await c.req.json<{ reason?: string }>()
  if (!reason) return c.json({ error: '差し戻しの理由が必要です' }, 400)
  await setStatus(id, 'rejected')
  return c.json({ status: 'rejected' })
})

listen(app)
