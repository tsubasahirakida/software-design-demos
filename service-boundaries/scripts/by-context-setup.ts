// 4つのサービスの起動と、経費申請の操作の手順
import { startCluster, type Cluster, type Who } from '../platform/cluster.js'

export const sato: Who = { user: 'sato' }
export const suzuki: Who = { user: 'suzuki', role: 'manager' }
export const takahashi: Who = { user: 'takahashi', role: 'accounting' }

export const startByContext = (env: Record<string, string> = {}) =>
  startCluster(
    ['organization', 'notification', 'payment', 'expense'].map((name) => ({
      name,
      entry: `by-context/services/${name}/main.ts`,
      env,
    })),
  )

export const item = (amount: number) => ({
  date: '2026-12-02',
  category: 'transport',
  amount,
  memo: '',
})

// 明細が1件ある下書きを作り、その URL を返す
export async function createDraft(
  cluster: Cluster,
  amount: number,
): Promise<string> {
  const created = await cluster.request('expense', 'POST', '/reports', sato)
  const url = `/reports/${(JSON.parse(created.text) as { id: string }).id}`
  await cluster.request('expense', 'POST', `${url}/items`, sato, item(amount))
  return url
}
