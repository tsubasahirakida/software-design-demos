import { DatabaseSync } from 'node:sqlite'
import type { Hono } from 'hono'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { compose } from '../src/compose.js'

let db: DatabaseSync

beforeEach(() => {
  db = new DatabaseSync(':memory:')
  vi.spyOn(console, 'log').mockImplementation(() => {})
})
afterEach(() => {
  db.close()
  vi.restoreAllMocks()
})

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

async function approved(app: Hono): Promise<string> {
  const res = await post(app, '/reports', 'sato')
  const { id } = (await res.json()) as { id: string }
  await post(app, `/reports/${id}/items`, 'sato', '', {
    date: '2026-12-01',
    category: 'other',
    amount: 1200,
    memo: '',
  })
  await post(app, `/reports/${id}/submit`, 'sato')
  await post(app, `/reports/${id}/approve`, 'suzuki', 'manager')
  return id
}

describe('出来事を受ける', () => {
  it('承認して支払うと、申請が支払い済みになる', async () => {
    const { app, payment } = compose(db)
    const id = await approved(app)
    expect(payment.list()).toHaveLength(1)
    await post(app, `/reports/${id}/pay`, 'takahashi', 'accounting')
    // 経費申請の中は読めないので、公開している HTTP の一覧で確かめる
    const list = await (await app.request('/reports')).json()
    expect(list).toMatchObject([{ id, status: '支払い済み' }])
  })
})
