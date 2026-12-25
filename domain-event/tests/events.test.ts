import type { Hono } from 'hono'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createNaivePayments } from '../naive-receiver/payments.js'
import { DirectCallReport } from '../direct-call/expense-report.js'
import { approve } from '../return-events/approve.js'
import { buildApp as buildWithAudit } from '../with-audit/main.js'
import { compose } from '../src/compose.js'
import { reportId } from '../src/domain/model/ids.js'
import { createMemoryReports } from '../src/infrastructure/memory-reports.js'
import { createPayments } from '../src/payment/payments.js'
import { toPublished } from '../src/published.js'
import { at, draft, sato, suzuki } from './support.js'

const route = { supervisorId: suzuki.userId, needsAccounting: false }

beforeEach(() => {
  vi.spyOn(console, 'log').mockImplementation(() => {})
  vi.spyOn(console, 'error').mockImplementation(() => {})
})
afterEach(() => vi.restoreAllMocks())

function post(
  app: Hono,
  path: string,
  user: string,
  role = '',
  body?: unknown,
) {
  return app.request(path, {
    method: 'POST',
    headers: { 'x-user-id': user, 'x-role': role },
    body: body === undefined ? null : JSON.stringify(body),
  })
}

async function submitted(app: Hono): Promise<string> {
  const res = await post(app, '/reports', 'sato')
  const { id } = (await res.json()) as { id: string }
  await post(app, `/reports/${id}/items`, 'sato', '', {
    date: '2026-12-01',
    category: 'other',
    amount: 1200,
    memo: '',
  })
  await post(app, `/reports/${id}/submit`, 'sato')
  return id
}

const approveBy = (app: Hono, id: string) =>
  post(app, `/reports/${id}/approve`, 'suzuki', 'manager')

const approvedEvent = () => {
  const report = draft(reportId('1'))
  report.submit(sato, at)
  report.pullEvents()
  report.approve(suzuki, route, at)
  const [event] = report.pullEvents()
  if (event?.type !== 'ReportApproved') throw new Error('承認されていない')
  return event
}

describe('出来事を受ける', () => {
  it('承認すると、支払いが依頼される', async () => {
    const { app, payments } = compose(createMemoryReports())
    const id = await submitted(app)
    await approveBy(app, id)
    expect(payments.list()).toMatchObject([
      { reportId: id, status: 'requested' },
    ])
  })

  it('支払うと、申請が支払い済みになる', async () => {
    const reports = createMemoryReports()
    const { app } = compose(reports)
    const id = await submitted(app)
    await approveBy(app, id)
    const res = await post(app, `/reports/${id}/pay`, 'takahashi', 'accounting')
    expect(await res.json()).toEqual({ status: 'paid' })
    expect((await reports.findById(reportId(id)))?.status).toBe('paid')
  })

  it('同じ出来事が2回届いても、支払いは1つ', () => {
    const payments = createPayments(() => Promise.resolve())
    const event = toPublished(approvedEvent())
    payments.onReportApproved(event)
    payments.onReportApproved(event)
    expect(payments.list()).toHaveLength(1)
  })

  it('悪い例の受け手は、2つ作る', () => {
    const payments = createNaivePayments()
    const event = toPublished(approvedEvent())
    payments.onReportApproved(event)
    payments.onReportApproved(event)
    expect(payments.list()).toHaveLength(2)
  })

  it('支払い済みの知らせが2回来ても、状態は変わらず出来事も増えない', () => {
    const report = draft(reportId('1'))
    report.submit(sato, at)
    report.approve(suzuki, route, at)
    report.markAsPaid(at)
    report.pullEvents()
    expect(report.markAsPaid(at).ok).toBe(true)
    expect(report.pullEvents()).toEqual([])
  })

  it('支払ったあとに同じ出来事が届いても、completed のまま', async () => {
    const payments = createPayments(() => Promise.resolve())
    const event = toPublished(approvedEvent())
    payments.onReportApproved(event)
    await payments.pay(event.reportId, 'accounting')
    payments.onReportApproved(event)
    expect(payments.list()).toMatchObject([{ status: 'completed' }])
  })

  it('出来事はあとから変えられない', () => {
    expect(Object.isFrozen(approvedEvent())).toBe(true)
  })

  it('差し戻しの出来事も、あとから変えられない', () => {
    const report = draft(reportId('1'))
    report.submit(sato, at)
    report.pullEvents()
    report.reject(suzuki, '領収書がない', route, at)
    const [event] = report.pullEvents()
    expect(event?.type).toBe('ReportRejected')
    expect(Object.isFrozen(event)).toBe(true)
  })
})

describe('失敗', () => {
  it('保存のあと配る前に止まると、承認済みなのに支払いがない', async () => {
    const reports = createMemoryReports()
    const { app, payments } = compose(reports, {
      wrap: (publisher) => ({
        publish(events) {
          if (events.some((e) => e.type === 'ReportApproved')) {
            return Promise.reject(new Error('プロセスが止まった'))
          }
          return publisher.publish(events)
        },
      }),
    })
    const id = await submitted(app)
    expect((await approveBy(app, id)).status).toBe(500)
    expect((await reports.findById(reportId(id)))?.status).toBe('approved')
    expect(payments.list()).toEqual([])
    // やり直しても、承認はもう終わっている
    expect((await approveBy(app, id)).status).toBe(409)
    expect(payments.list()).toEqual([])
  })

  it('通知が失敗しても、承認と支払いの依頼は進む', async () => {
    const { app, payments } = compose(createMemoryReports(), {
      notifier: {
        send() {
          throw new Error('メールサーバに届かない')
        },
      },
    })
    const id = await submitted(app)
    expect((await approveBy(app, id)).status).toBe(200)
    expect(payments.list()).toHaveLength(1)
  })

  it('支払いの受け手が失敗すると、記録だけ残して成功になる', async () => {
    const { app, payments } = compose(createMemoryReports())
    vi.spyOn(payments, 'onReportApproved').mockImplementation(() => {
      throw new Error('支払いの保存に失敗')
    })
    const id = await submitted(app)
    expect((await approveBy(app, id)).status).toBe(200)
    expect(payments.list()).toEqual([])
    expect(console.error).toHaveBeenCalledWith(
      '[受け手の失敗] ReportApproved: Error: 支払いの保存に失敗',
    )
  })

  it('悪い例の直接呼び出しは、保存の前に支払いを作る', () => {
    const payments = createPayments(() => Promise.resolve())
    const report = new DirectCallReport(payments, { send: () => {} })
    report.approve()
    expect(payments.list()).toHaveLength(1)
  })
})

describe('受け手を足す・別の出し方', () => {
  it('監査の記録を足せる', async () => {
    const lines: string[] = []
    const app = buildWithAudit((line) => lines.push(line))
    const id = await submitted(app)
    await approveBy(app, id)
    expect(lines).toEqual([
      `[監査] ReportSubmitted 申請 ${id}`,
      `[監査] ReportApproved 申請 ${id}`,
    ])
  })

  it('戻り値で返す形は、元の値を変えない', () => {
    const report = { id: '1', status: 'submitted' } as const
    const result = approve(report, at)
    expect(report.status).toBe('submitted')
    expect(result).toMatchObject({ report: { status: 'approved' } })
  })
})
