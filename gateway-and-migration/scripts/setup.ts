// 段階ごとに起動するプロセスと、クライアントの操作
import { join } from 'node:path'
import { existsSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import {
  startCluster,
  type Cluster,
  type ServiceSpec,
  type Who,
} from '../platform/cluster.js'

export const sato: Who = { user: 'sato' }
export const suzuki: Who = { user: 'suzuki', role: 'manager' }
export const takahashi: Who = { user: 'takahashi', role: 'accounting' }

export type Stage = 0 | 1 | 2

const SUBSCRIPTIONS = JSON.stringify({
  'expense.report_approved': [
    { service: 'payment', path: '/events/report-approved' },
  ],
  'payment.completed': [
    { service: 'monolith', path: '/events/payment-completed' },
  ],
})

// 段階0はモノリスと Gateway だけ。段階1から支払いと仲介役が増える
export function specs(stage: Stage): ServiceSpec[] {
  const gateway = {
    name: 'gateway',
    entry: 'services/gateway/main.ts',
    env: { PAYMENT_UPSTREAM: stage === 0 ? 'monolith' : 'payment' },
  }
  const monolith = {
    name: 'monolith',
    entry: `stage${stage}/monolith.ts`,
  }
  if (stage === 0) return [monolith, gateway]
  return [
    monolith,
    gateway,
    { name: 'payment', entry: 'services/payment/main.ts' },
    {
      name: 'broker',
      entry: 'services/broker/main.ts',
      env: { SUBSCRIPTIONS },
    },
  ]
}

export const start = (stage: Stage) => startCluster(specs(stage))

// 動いたまま段階を切り替える。DB のファイルは残る
export async function switchTo(cluster: Cluster, stage: Stage) {
  for (const name of ['gateway', 'monolith', 'payment', 'broker']) {
    await cluster.stop(name)
  }
  for (const spec of specs(stage)) await cluster.start(spec)
}

export const sleep = (ms: number) =>
  new Promise((resolve) => setTimeout(resolve, ms))

function unsent(cluster: Cluster, db: string, table: string): number {
  const file = join(cluster.dir, `${db}.db`)
  if (!existsSync(file)) return 0
  using connection = new DatabaseSync(file, { readOnly: true, timeout: 2000 })
  const exists = connection
    .prepare('SELECT 1 FROM sqlite_master WHERE name = ?')
    .get(table)
  if (!exists) return 0
  return connection.prepare(`SELECT 1 FROM ${table} WHERE sent = 0`).all()
    .length
}

// Outbox の未送信と、仲介役の未配送が、どちらもなくなるまで待つ
export async function settle(cluster: Cluster, limitMs = 5000) {
  const startedAt = Date.now()
  let quiet = 0
  while (quiet < 2 && Date.now() - startedAt < limitMs) {
    await sleep(100)
    const reply = await cluster.request('broker', 'GET', '/_queue')
    // 段階0には仲介役がない
    if (reply.status === 0) return
    const waiting =
      (JSON.parse(reply.text) as unknown[]).length +
      unsent(cluster, 'monolith', 'expense_outbox') +
      unsent(cluster, 'payment', 'payment_outbox')
    quiet = waiting === 0 ? quiet + 1 : 0
  }
}

// クライアントは Gateway だけを知っている
export const call = (
  cluster: Cluster,
  method: 'GET' | 'POST',
  path: string,
  who: Who,
  body?: unknown,
) => cluster.request('gateway', method, path, who, body)

// 申請を作って提出し、上長が承認するところまで
export async function approved(cluster: Cluster): Promise<string> {
  const created = await call(cluster, 'POST', '/reports', sato)
  const url = `/reports/${(JSON.parse(created.text) as { id: string }).id}`
  await call(cluster, 'POST', `${url}/items`, sato, {
    date: '2026-12-02',
    category: 'transport',
    amount: 1200,
    memo: '',
  })
  await call(cluster, 'POST', `${url}/submit`, sato)
  await call(cluster, 'POST', `${url}/approve`, suzuki)
  await settle(cluster)
  return url
}
