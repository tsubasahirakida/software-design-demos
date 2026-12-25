// 5つのプロセス（4サービスと仲介役）の起動と、経費申請の操作の手順
import {
  startCluster,
  type Cluster,
  type ServiceSpec,
  type Who,
} from '../platform/cluster.js'

export const sato: Who = { user: 'sato' }
export const suzuki: Who = { user: 'suzuki', role: 'manager' }
export const takahashi: Who = { user: 'takahashi', role: 'accounting' }

const SUBSCRIPTIONS = JSON.stringify({
  'expense.report_approved': [
    { service: 'payment', path: '/events/report-approved' },
  ],
  'payment.completed': [
    { service: 'expense', path: '/events/payment-completed' },
  ],
  'notification.requested': [
    { service: 'notification', path: '/events/notification-requested' },
  ],
  'organization.employee_changed': [
    { service: 'expense', path: '/events/employee-changed' },
  ],
})

export const specs = (env: Record<string, string> = {}): ServiceSpec[] =>
  ['organization', 'notification', 'payment', 'expense', 'broker'].map(
    (name) => ({
      name,
      entry: `services/${name}/main.ts`,
      env: { SUBSCRIPTIONS, ...env },
    }),
  )

export async function start(env: Record<string, string> = {}) {
  const cluster = await startCluster(specs(env))
  // 経費申請の写しに、社員を一度ぜんぶ取り込む
  await cluster.request('organization', 'POST', '/resync')
  await settle(cluster)
  await cluster.calls()
  return cluster
}

export const item = (amount: number) => ({
  date: '2026-12-02',
  category: 'transport',
  amount,
  memo: '',
})

// 明細が1件ある下書きを作り、その URL を返す
export async function createDraft(
  cluster: Cluster,
  applicant: Who = sato,
): Promise<string> {
  const created = await cluster.request(
    'expense',
    'POST',
    '/reports',
    applicant,
  )
  const url = `/reports/${(JSON.parse(created.text) as { id: string }).id}`
  await cluster.request(
    'expense',
    'POST',
    `${url}/items`,
    applicant,
    item(1200),
  )
  return url
}

// 提出して上長が承認すると、この金額なら承認済みになる
export async function createWaiting(
  cluster: Cluster,
  applicant: Who = sato,
): Promise<string> {
  const url = await createDraft(cluster, applicant)
  await cluster.request('expense', 'POST', `${url}/submit`, applicant)
  return url
}

export async function statusOf(cluster: Cluster, url: string) {
  const list = await cluster.request('expense', 'GET', '/reports')
  if (list.status !== 200) return `不明（${list.status}）`
  const rows = JSON.parse(list.text) as { id: string; status: string }[]
  return rows.find((r) => url.endsWith(r.id))?.status ?? 'ない'
}

export async function paymentsOf(cluster: Cluster, url: string) {
  const reply = await cluster.request('payment', 'GET', '/payments')
  if (reply.status === 0) return undefined
  const rows = JSON.parse(reply.text) as { reportId: string; status: string }[]
  return rows.filter((p) => url.endsWith(p.reportId))
}

export const sleep = (ms: number) =>
  new Promise((resolve) => setTimeout(resolve, ms))

// 仲介役が預かっているものが、すべて届くまで待つ
export async function settle(
  cluster: Cluster,
  limitMs = 3000,
): Promise<number> {
  const startedAt = Date.now()
  for (;;) {
    const reply = await cluster.request('broker', 'GET', '/_queue')
    const rest = (JSON.parse(reply.text) as unknown[]).length
    if (rest === 0 || Date.now() - startedAt > limitMs) return rest
    await sleep(50)
  }
}
