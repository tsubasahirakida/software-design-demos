import type { Hono } from 'hono'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { buildApp as anemicForgot } from '../anemic-forgot-reject/main.js'
import { buildApp as anemic } from '../anemic-with-change/main.js'
import { buildApp as modelForgot } from '../domain-model-forgot-reject/main.js'
import { buildApp as model } from '../domain-model-with-change/main.js'
import { buildApp as scriptsForgot } from '../transaction-script-forgot-reject/main.js'
import { buildApp as scripts } from '../transaction-script-with-change/main.js'

// FORGOT_REJECT=1 を付けると、差し戻しを直し忘れた版に同じテストを当てる（失敗する）
const targets: [string, () => Hono][] = process.env['FORGOT_REJECT']
  ? [
      ['transaction-script-forgot-reject', scriptsForgot],
      ['anemic-forgot-reject', anemicForgot],
      ['domain-model-forgot-reject', modelForgot],
    ]
  : [
      ['transaction-script-with-change', scripts],
      ['anemic-with-change', anemic],
      ['domain-model-with-change', model],
    ]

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

beforeEach(() => {
  vi.spyOn(console, 'log').mockImplementation(() => {})
})
afterEach(() => {
  vi.restoreAllMocks()
})

describe.each(targets)('%s', (_name, build) => {
  it('経理の承認待ちの申請は、経理が差し戻せる', async () => {
    const app = build()
    await post(app, '/reports', 'sato')
    await post(app, '/reports/1/items', 'sato', '', {
      date: '2026-12-02',
      category: 'lodging',
      amount: 100_000,
      memo: '',
    })
    await post(app, '/reports/1/submit', 'sato')
    await post(app, '/reports/1/approve', 'suzuki', 'manager')
    const res = await post(
      app,
      '/reports/1/reject',
      'takahashi',
      'accounting',
      {
        reason: '領収書を確認できない',
      },
    )
    expect(res.status).toBe(200)
  })
})
