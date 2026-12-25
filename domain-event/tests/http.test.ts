import { DatabaseSync } from 'node:sqlite'
import type { Hono } from 'hono'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { buildApp } from '../src/main.js'
import { buildApp as buildWithSqlite } from '../with-sqlite/main.js'

let db: DatabaseSync | undefined

function buildSqliteApp(): Hono {
  db = new DatabaseSync(':memory:')
  return buildWithSqlite(db)
}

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

// 申請を作り、その URL を返す。ID は毎回変わる
async function create(app: Hono): Promise<string> {
  const res = await post(app, '/reports', 'sato')
  const { id } = (await res.json()) as { id: string }
  return `/reports/${id}`
}

const item = (amount: number) => ({
  date: '2026-12-01',
  category: 'other',
  amount,
  memo: '',
})

async function submitted(app: Hono, amount: number): Promise<string> {
  const url = await create(app)
  await post(app, `${url}/items`, 'sato', '', item(amount))
  await post(app, `${url}/submit`, 'sato')
  return url
}

beforeEach(() => {
  vi.spyOn(console, 'log').mockImplementation(() => {})
})
afterEach(() => {
  db?.close()
  db = undefined
  vi.restoreAllMocks()
})
// 準備:ここまで

describe.each([
  ['メモリ', buildApp],
  ['SQLite', buildSqliteApp],
])('%s の版', (_name, build) => {
  it('明細がない申請は提出できない', async () => {
    const app = build()
    const url = await create(app)
    const res = await post(app, `${url}/submit`, 'sato')
    expect(res.status).toBe(409)
  })

  it('明細1件の金額は1,000万円まで', async () => {
    const app = build()
    const url = await create(app)
    const statuses = []
    for (const amount of [10_000_000, 10_000_001, Number.MAX_SAFE_INTEGER]) {
      const res = await post(app, `${url}/items`, 'sato', '', item(amount))
      statuses.push(res.status)
    }
    expect(statuses).toEqual([201, 400, 400])
  })

  it('金額は1円以上の整数', async () => {
    const app = build()
    const url = await create(app)
    for (const amount of [0, -1, 1.5]) {
      const res = await post(app, `${url}/items`, 'sato', '', item(amount))
      expect(res.status).toBe(400)
    }
  })

  it('自分の申請は承認できない', async () => {
    const app = build()
    const url = await submitted(app, 1000)
    const res = await post(app, `${url}/approve`, 'sato', 'manager')
    expect(res.status).toBe(403)
  })

  it('提出したあとは明細を変えられない', async () => {
    const app = build()
    const url = await submitted(app, 1000)
    const res = await post(app, `${url}/items`, 'sato', '', item(1))
    expect(res.status).toBe(409)
  })

  it('承認の前には支払えない', async () => {
    const app = build()
    const url = await submitted(app, 1000)
    const res = await post(app, `${url}/pay`, 'takahashi', 'accounting')
    expect(res.status).toBe(409)
  })

  it('差し戻した申請は下書きに戻して出し直せる', async () => {
    const app = build()
    const url = await submitted(app, 1000)
    await post(app, `${url}/reject`, 'suzuki', 'manager', {
      reason: '領収書がありません',
    })
    await post(app, `${url}/reopen`, 'sato')
    const res = await post(app, `${url}/submit`, 'sato')
    expect(await res.json()).toEqual({ status: 'submitted' })
  })

  it('10万円未満は上長の承認で承認済みになる', async () => {
    const app = build()
    const url = await submitted(app, 99_999)
    const res = await post(app, `${url}/approve`, 'suzuki', 'manager')
    expect(await res.json()).toEqual({ status: 'approved' })
  })

  it('10万円以上は、経理の承認で承認済みになる', async () => {
    const app = build()
    const url = await submitted(app, 100_000)
    const first = await post(app, `${url}/approve`, 'suzuki', 'manager')
    expect(await first.json()).toEqual({ status: 'awaiting_accounting' })
    const second = await post(app, `${url}/approve`, 'takahashi', 'accounting')
    expect(await second.json()).toEqual({ status: 'approved' })
  })

  it('経理の承認待ちは、上長の操作では進まない', async () => {
    const app = build()
    const url = await submitted(app, 100_000)
    await post(app, `${url}/approve`, 'suzuki', 'manager')
    const res = await post(app, `${url}/approve`, 'suzuki', 'manager')
    expect(res.status).toBe(403)
  })

  it('10万円の申請を経理が差し戻せる', async () => {
    const app = build()
    const url = await submitted(app, 100_000)
    await post(app, `${url}/approve`, 'suzuki', 'manager')
    const res = await post(app, `${url}/reject`, 'takahashi', 'accounting', {
      reason: '領収書がありません',
    })
    expect(await res.json()).toEqual({ status: 'rejected' })
  })

  it('申請者は経理の役割でも自分の申請を承認できない', async () => {
    const app = build()
    const url = await submitted(app, 100_000)
    await post(app, `${url}/approve`, 'suzuki', 'manager')
    const res = await post(app, `${url}/approve`, 'sato', 'accounting')
    expect(res.status).toBe(403)
  })

  it('同じ上長の承認が重なると、片方は 409 になる', async () => {
    const app = build()
    const url = await submitted(app, 1000)
    const responses = await Promise.all([
      post(app, `${url}/approve`, 'suzuki', 'manager'),
      post(app, `${url}/approve`, 'suzuki', 'manager'),
    ])
    expect(responses.map((r) => r.status)).toEqual([200, 409])
  })

  it('上長でない manager は承認できない', async () => {
    const app = build()
    const url = await submitted(app, 1000)
    const res = await post(app, `${url}/approve`, 'tanaka', 'manager')
    expect(res.status).toBe(403)
  })

  it('上長でない manager は差し戻せない', async () => {
    const app = build()
    const url = await submitted(app, 1000)
    const res = await post(app, `${url}/reject`, 'tanaka', 'manager', {
      reason: '領収書がありません',
    })
    expect(res.status).toBe(403)
  })

  it('月の合計が50万円を超える提出は 409', async () => {
    const app = build()
    await submitted(app, 400_000)
    const url = await create(app)
    await post(app, `${url}/items`, 'sato', '', item(100_001))
    const res = await post(app, `${url}/submit`, 'sato')
    expect(await res.json()).toEqual({ error: '月の上限を超えます' })
  })

  it('月の合計が50万円ちょうどなら提出できる', async () => {
    const app = build()
    await submitted(app, 400_000)
    const url = await create(app)
    await post(app, `${url}/items`, 'sato', '', item(100_000))
    const res = await post(app, `${url}/submit`, 'sato')
    expect(res.status).toBe(200)
  })

  // 上限は申請をまたぐので、集約の版では守れない
  it('同時に2つ提出すると、上限を超えて両方通る', async () => {
    const app = build()
    const urls: string[] = []
    for (let i = 0; i < 2; i++) {
      const url = await create(app)
      await post(app, `${url}/items`, 'sato', '', item(300_000))
      urls.push(url)
    }
    const responses = await Promise.all(
      urls.map((url) => Promise.resolve(post(app, `${url}/submit`, 'sato'))),
    )
    expect(responses.map((r) => r.status)).toEqual([200, 200])
  })
})
