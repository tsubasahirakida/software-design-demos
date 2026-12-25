// 合成：申請と支払いの状態を、2つの行き先から取って1つにする
import type { Context } from 'hono'
import { callUpstream, headersOf, type Upstream } from './forward.js'

type Report = { id: string; status: string; total: number }
type Payment = { reportId: string; status: string }

export const detail = (payment: Upstream) => async (c: Context) => {
  const headers = headersOf(c)
  const get = async <T>(upstream: Upstream, path: string): Promise<T> => {
    const response = await callUpstream(upstream, path, { headers })
    if (!response.ok) throw new Error(`${upstream}: ${response.status}`)
    return (await response.json()) as T
  }

  const [reports, payments] = await Promise.all([
    get<Report[]>('monolith', '/reports'),
    // 支払いが読めなくても、申請は返す
    get<Payment[]>(payment, '/payments').catch(() => undefined),
  ])
  c.header('x-served-by', 'gateway')
  const id = c.req.param('id')
  const report = reports.find((r) => r.id === id)
  if (!report) return c.json({ error: '申請がありません' }, 404)

  if (!payments) return c.json({ report, paymentUnavailable: true })
  const found = payments.find((p) => p.reportId === id)
  return c.json({ report, payment: found?.status ?? null })
}
