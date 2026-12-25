// 申請者に過去の申請が past 件ある状態で、1件の提出と承認の SELECT を数える。
// amount が10万円以上なら、上長のあとの経理の承認も数える
import { DatabaseSync } from 'node:sqlite'
import { compose } from '../src/compose.js'
import { selectsDuring } from './query-count.js'

export async function measure(past: number, amount = 100) {
  using db = new DatabaseSync(':memory:')
  // 1回目でテーブルを作り切り、2回目の組み立てを測る。
  // 文を用意したあとにスキーマが変わると、最初の実行が2回に数えられる
  compose(db, () => {})
  const { app } = compose(db, () => {})

  async function post(path: string, user: string, role = '', body?: object) {
    const response = await app.request(path, {
      method: 'POST',
      headers: { 'x-user-id': user, 'x-role': role },
      body: body ? JSON.stringify(body) : null,
    })
    if (!response.ok) throw new Error(`${path}: ${response.status}`)
    return response
  }

  async function draft(yen = 100): Promise<string> {
    const created = await post('/reports', 'sato')
    const { id } = (await created.json()) as { id: string }
    await post(`/reports/${id}/items`, 'sato', '', {
      date: '2026-12-01',
      category: 'other',
      amount: yen,
      memo: '',
    })
    return `/reports/${id}`
  }

  for (let i = 0; i < past; i++) await draft()
  const url = await draft(amount)

  const submit = await selectsDuring(db, () => post(`${url}/submit`, 'sato'))
  const approve = await selectsDuring(db, () =>
    post(`${url}/approve`, 'suzuki', 'manager'),
  )
  const accounting =
    amount >= 100_000
      ? await selectsDuring(db, () =>
          post(`${url}/approve`, 'takahashi', 'accounting'),
        )
      : []
  return { submit, approve, accounting }
}
