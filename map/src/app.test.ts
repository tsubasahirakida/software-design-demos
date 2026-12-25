import type { Hono } from 'hono'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createApp as createChangedApp } from './app-with-change.js'
import { createApp } from './app.js'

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

// ルールを1つ確かめるだけでも、下書きの作成から順に HTTP で呼ぶ必要がある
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
  // 通知はハンドラの中の console.log なので、止めるにも確かめるにもここを差し替える
  vi.spyOn(console, 'log').mockImplementation(() => {})
})
afterEach(() => {
  vi.restoreAllMocks()
})

describe.each([
  ['app.ts', createApp],
  ['app-with-change.ts', createChangedApp],
])('%s', (_name, create) => {
  it('明細がない申請は提出できない', async () => {
    const app = create()
    await post(app, '/reports', 'sato')
    const res = await post(app, '/reports/1/submit', 'sato')
    expect(res.status).toBe(409)
  })

  it('金額は1円以上の整数', async () => {
    const app = create()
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
    const app = create()
    await submitted(app, 1000)
    const res = await post(app, '/reports/1/approve', 'sato', 'manager')
    expect(res.status).toBe(403)
  })

  it('提出したあとは明細を変えられない', async () => {
    const app = create()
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
    const app = create()
    await submitted(app, 1000)
    const res = await post(app, '/reports/1/pay', 'takahashi', 'accounting')
    expect(res.status).toBe(409)
  })

  it('差し戻した申請は下書きに戻して出し直せる', async () => {
    const app = create()
    await submitted(app, 1000)
    await post(app, '/reports/1/reject', 'suzuki', 'manager', {
      reason: '領収書がありません',
    })
    await post(app, '/reports/1/reopen', 'sato')
    const res = await post(app, '/reports/1/submit', 'sato')
    expect(await res.json()).toEqual({ status: 'submitted' })
  })

  it('10万円未満は上長の承認で承認済みになる', async () => {
    const app = create()
    await submitted(app, 99_999)
    const res = await post(app, '/reports/1/approve', 'suzuki', 'manager')
    expect(await res.json()).toEqual({ status: 'approved' })
  })
})

describe('変更要求: 10万円以上は経理の承認も必要', () => {
  it('上長の承認後は経理の承認待ちになる', async () => {
    const app = createChangedApp()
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
    const app = createChangedApp()
    await submitted(app, 100_000)
    await post(app, '/reports/1/approve', 'suzuki', 'manager')
    const res = await post(app, '/reports/1/approve', 'suzuki', 'manager')
    expect(res.status).toBe(403)
  })

  it('申請者は経理の役割でも自分の申請を承認できない', async () => {
    const app = createChangedApp()
    await submitted(app, 100_000)
    await post(app, '/reports/1/approve', 'suzuki', 'manager')
    const res = await post(app, '/reports/1/approve', 'sato', 'accounting')
    expect(res.status).toBe(403)
  })
})
