// 5つのプロセス（4サービスと仲介役）の起動と、経費申請の操作の手順
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import {
  startCluster,
  type Cluster,
  type ServiceSpec,
  type Who,
} from '../platform/cluster.js'

export const sato: Who = { user: 'sato' }
export const tanaka: Who = { user: 'tanaka' }
export const suzuki: Who = { user: 'suzuki', role: 'manager' }
export const takahashi: Who = { user: 'takahashi', role: 'accounting' }

const to = (service: string, path: string) => [{ service, path }]

const SUBSCRIPTIONS = JSON.stringify({
  'expense.report_approved': to('payment', '/events/report-approved'),
  'payment.create': to('payment', '/commands/create-payment'),
  'payment.completed': to('expense', '/events/payment-completed'),
  'payment.failed': to('expense', '/events/payment-failed'),
  'notification.requested': to(
    'notification',
    '/events/notification-requested',
  ),
  'organization.employee_changed': to('expense', '/events/employee-changed'),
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

// 落ちたサービスを、壊すスイッチなしで起動し直す
export async function restart(
  cluster: Cluster,
  name: string,
  env: Record<string, string> = {},
) {
  await cluster.exited(name)
  for (const spec of specs(env).filter((s) => s.name === name)) {
    await cluster.start(spec)
  }
}

// サービスの DB を、外から読み取り専用でのぞく
export function query(cluster: Cluster, service: string, sql: string) {
  const file = join(cluster.dir, `${service}.db`)
  using db = new DatabaseSync(file, { readOnly: true, timeout: 2000 })
  return db.prepare(sql).all()
}

const unsent = (cluster: Cluster) =>
  ['organization', 'expense', 'payment'].reduce(
    (sum, service) =>
      sum +
      query(cluster, service, `SELECT 1 FROM ${service}_outbox WHERE sent = 0`)
        .length,
    0,
  )

export const sleep = (ms: number) =>
  new Promise((resolve) => setTimeout(resolve, ms))

// Outbox の未送信と、仲介役の未配送が、どちらもなくなるまで待つ
export async function settle(cluster: Cluster, limitMs = 5000) {
  const startedAt = Date.now()
  let quiet = 0
  while (quiet < 2 && Date.now() - startedAt < limitMs) {
    await sleep(100)
    const reply = await cluster.request('broker', 'GET', '/_queue')
    const queued = (JSON.parse(reply.text) as unknown[]).length
    // 続けて2回、何も残っていなければ、流れ切ったとみなす
    quiet = queued === 0 && unsent(cluster) === 0 ? quiet + 1 : 0
  }
}

export async function createWaiting(
  cluster: Cluster,
  applicant: Who = sato,
): Promise<string> {
  const post = (path: string, body?: unknown) =>
    cluster.request('expense', 'POST', path, applicant, body)
  const created = await post('/reports')
  const url = `/reports/${(JSON.parse(created.text) as { id: string }).id}`
  await post(`${url}/items`, {
    date: '2026-12-02',
    category: 'transport',
    amount: 1200,
    memo: '',
  })
  await post(`${url}/submit`)
  await settle(cluster)
  return url
}

export const approve = (cluster: Cluster, url: string) =>
  cluster.request('expense', 'POST', `${url}/approve`, suzuki)

export const pay = (cluster: Cluster, url: string) =>
  cluster.request('payment', 'POST', `${url}/pay`, takahashi)

export async function statusOf(cluster: Cluster, url: string) {
  const list = await cluster.request('expense', 'GET', '/reports')
  if (list.status !== 200) return `不明（${list.status}）`
  const rows = JSON.parse(list.text) as { id: string; status: string }[]
  return rows.find((r) => url.endsWith(r.id))?.status ?? 'ない'
}

export async function paymentsOf(cluster: Cluster, url: string) {
  const reply = await cluster.request('payment', 'GET', '/payments')
  if (reply.status === 0) return []
  const rows = JSON.parse(reply.text) as { reportId: string; status: string }[]
  return rows.filter((p) => url.endsWith(p.reportId))
}

export async function notifications(cluster: Cluster) {
  const reply = await cluster.request('notification', 'GET', '/notifications')
  return JSON.parse(reply.text) as string[]
}
