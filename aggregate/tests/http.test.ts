import type { Hono } from 'hono'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { buildApp } from '../src/main.js'
import { buildApp as buildChangedApp } from '../with-change/main.js'

// 準備:ここから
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

async function submitted(app: Hono, amount: number) {
  await post(app, '/reports', 'sato')
  await post(app, '/reports/1/items', 'sato', '', {
    date: '2026-12-01',
    category: 'other',
    amount,
    memo: '',
  })
  await post(app, '/reports/1/submit', 'sato')
}

beforeEach(() => {
  vi.spyOn(console, 'log').mockImplementation(() => {})
})
afterEach(() => {
  vi.restoreAllMocks()
})
// 準備:ここまで

describe.each([
  ['src', buildApp],
  ['with-change', buildChangedApp],
])('%s', (_name, build) => {
  it('明細がない申請は提出できない', async () => {
    const app = build()
    await post(app, '/reports', 'sato')
    const res = await post(app, '/reports/1/submit', 'sato')
    expect(res.status).toBe(409)
  })

  it('明細1件の金額は1,000万円まで', async () => {
    const app = build()
    await post(app, '/reports', 'sato')
    const statuses = []
    for (const amount of [10_000_000, 10_000_001, Number.MAX_SAFE_INTEGER]) {
      const res = await post(app, '/reports/1/items', 'sato', '', {
        date: '2026-12-01',
        category: 'other',
        amount,
        memo: '',
      })
      statuses.push(res.status)
    }
    expect(statuses).toEqual([201, 400, 400])
  })

  it('金額は1円以上の整数', async () => {
    const app = build()
    await post(app, '/reports', 'sato')
    for (const amount of [0, -1, 1.5]) {
      const res = await post(app, '/reports/1/items', 'sato', '', {
        date: '2026-12-01',
        category: 'other',
        amount,
        memo: '',
      })
      expect(res.status).toBe(400)
    }
  })

  it('自分の申請は承認できない', async () => {
    const app = build()
    await submitted(app, 1000)
    const res = await post(app, '/reports/1/approve', 'sato', 'manager')
    expect(res.status).toBe(403)
  })

  it('提出したあとは明細を変えられない', async () => {
    const app = build()
    await submitted(app, 1000)
    const res = await post(app, '/reports/1/items', 'sato', '', {
      date: '2026-12-01',
      category: 'other',
      amount: 1,
      memo: '',
    })
    expect(res.status).toBe(409)
  })

  it('承認の前には支払えない', async () => {
    const app = build()
    await submitted(app, 1000)
    const res = await post(app, '/reports/1/pay', 'takahashi', 'accounting')
    expect(res.status).toBe(409)
  })

  it('差し戻した申請は下書きに戻して出し直せる', async () => {
    const app = build()
    await submitted(app, 1000)
    await post(app, '/reports/1/reject', 'suzuki', 'manager', {
      reason: '領収書がありません',
    })
    await post(app, '/reports/1/reopen', 'sato')
    const res = await post(app, '/reports/1/submit', 'sato')
    expect(await res.json()).toEqual({ status: 'submitted' })
  })

  it('10万円未満は上長の承認で承認済みになる', async () => {
    const app = build()
    await submitted(app, 99_999)
    const res = await post(app, '/reports/1/approve', 'suzuki', 'manager')
    expect(await res.json()).toEqual({ status: 'approved' })
  })
})

describe('同じ申請への同時の操作', () => {
  it('2人の上長が同時に承認すると、片方は 409 になる', async () => {
    const app = buildApp()
    await submitted(app, 1000)
    const responses = await Promise.all([
      post(app, '/reports/1/approve', 'suzuki', 'manager'),
      post(app, '/reports/1/approve', 'tanaka', 'manager'),
    ])
    expect(responses.map((r) => r.status)).toEqual([200, 409])
  })
})

describe('変更要求: 10万円以上は経理の承認も必要', () => {
  it('上長の承認後は経理の承認待ちになる', async () => {
    const app = buildChangedApp()
    await submitted(app, 100_000)
    const first = await post(app, '/reports/1/approve', 'suzuki', 'manager')
    expect(await first.json()).toEqual({ status: 'awaiting_accounting' })
    const second = await post(
      app,
      '/reports/1/approve',
      'takahashi',
      'accounting',
    )
    expect(await second.json()).toEqual({ status: 'approved' })
  })

  it('経理の承認待ちは、上長の操作では進まない', async () => {
    const app = buildChangedApp()
    await submitted(app, 100_000)
    await post(app, '/reports/1/approve', 'suzuki', 'manager')
    const res = await post(app, '/reports/1/approve', 'suzuki', 'manager')
    expect(res.status).toBe(403)
  })

  it('10万円の申請を経理が差し戻せる', async () => {
    const app = buildChangedApp()
    await submitted(app, 100_000)
    await post(app, '/reports/1/approve', 'suzuki', 'manager')
    const res = await post(
      app,
      '/reports/1/reject',
      'takahashi',
      'accounting',
      {
        reason: '領収書がありません',
      },
    )
    expect(await res.json()).toEqual({ status: 'rejected' })
  })

  it('申請者は経理の役割でも自分の申請を承認できない', async () => {
    const app = buildChangedApp()
    await submitted(app, 100_000)
    await post(app, '/reports/1/approve', 'suzuki', 'manager')
    const res = await post(app, '/reports/1/approve', 'sato', 'accounting')
    expect(res.status).toBe(403)
  })
})
