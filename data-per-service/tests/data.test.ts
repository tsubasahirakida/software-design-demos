import { describe, expect, it } from 'vitest'
import type { Cluster } from '../platform/cluster.js'
import {
  createWaiting,
  paymentsOf,
  settle,
  start,
  suzuki,
} from '../scripts/setup.js'

async function withCluster(
  env: Record<string, string>,
  run: (cluster: Cluster) => Promise<void>,
) {
  const cluster = await start(env)
  try {
    await run(cluster)
  } finally {
    await cluster.shutdown()
  }
}

const approve = (cluster: Cluster, url: string) =>
  cluster.request('expense', 'POST', `${url}/approve`, suzuki)

const names = async (cluster: Cluster) => {
  const reply = await cluster.request('expense', 'GET', '/reports/pending')
  if (reply.status !== 200) return { status: reply.status, names: [] }
  const rows = JSON.parse(reply.text) as { applicantName: string }[]
  return { status: reply.status, names: rows.map((r) => r.applicantName) }
}

describe('サービスごとの DB', () => {
  it('写しがあれば、組織が止まっていても一覧と承認ができる', () =>
    withCluster({}, async (cluster) => {
      const url = await createWaiting(cluster)
      await cluster.stop('organization')
      expect(await names(cluster)).toEqual({ status: 200, names: ['佐藤'] })
      expect((await approve(cluster, url)).status).toBe(200)
    }))

  it('そのつど聞く形では、組織が止まると 502', () =>
    withCluster({ ORG_DATA: 'ask' }, async (cluster) => {
      const url = await createWaiting(cluster)
      await cluster.stop('organization')
      expect((await names(cluster)).status).toBe(502)
      expect((await approve(cluster, url)).status).toBe(502)
    }))

  it('古い版の知らせがあとから届いても、写しは戻らない', () =>
    withCluster({}, async (cluster) => {
      await createWaiting(cluster)
      const send = (name: string, revision: number) =>
        cluster.request(
          'expense',
          'POST',
          '/events/employee-changed',
          undefined,
          {
            type: 'organization.employee_changed',
            version: 1,
            eventId: `employee/sato/${revision}`,
            employeeId: 'sato',
            name,
            supervisorId: 'suzuki',
            revision,
          },
        )
      expect((await send('新しい名前', 3)).status).toBe(202)
      expect((await send('古い名前', 2)).status).toBe(202)
      expect((await names(cluster)).names).toEqual(['新しい名前'])
    }))

  it('支払いの記録は、承認のあとに届く', () =>
    withCluster({ BROKER_INTERVAL_MS: '500' }, async (cluster) => {
      const url = await createWaiting(cluster)
      await settle(cluster)
      await approve(cluster, url)
      expect(await paymentsOf(cluster, url)).toHaveLength(0)
      await settle(cluster)
      expect(await paymentsOf(cluster, url)).toHaveLength(1)
    }))
})
