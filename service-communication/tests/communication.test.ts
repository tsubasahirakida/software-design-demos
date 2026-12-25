import { describe, expect, it } from 'vitest'
import type { Cluster } from '../platform/cluster.js'
import {
  createWaiting,
  paymentsOf,
  settle,
  specs,
  start,
  statusOf,
  suzuki,
  takahashi,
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

describe('仲介役を通したやりとり', () => {
  it('承認すると支払い依頼が届き、支払うと申請が支払済みになる', () =>
    withCluster({}, async (cluster) => {
      const url = await createWaiting(cluster)
      expect((await approve(cluster, url)).status).toBe(200)
      expect(await settle(cluster)).toBe(0)
      const paid = await cluster.request(
        'payment',
        'POST',
        `${url}/pay`,
        takahashi,
      )
      expect(paid.status).toBe(200)
      expect(await settle(cluster)).toBe(0)
      expect(await statusOf(cluster, url)).toBe('支払い済み')
    }))

  it('支払いが止まっていても承認でき、再起動すると届く', () =>
    withCluster({}, async (cluster) => {
      const url = await createWaiting(cluster)
      await cluster.stop('payment')
      expect((await approve(cluster, url)).status).toBe(200)
      for (const spec of specs().filter((s) => s.name === 'payment')) {
        await cluster.start(spec)
      }
      expect(await settle(cluster)).toBe(0)
      expect(await paymentsOf(cluster, url)).toHaveLength(1)
    }))

  it('応答が失われて再配信されても、支払いは1件', () =>
    withCluster({}, async (cluster) => {
      const url = await createWaiting(cluster)
      await cluster.request('payment', 'POST', '/_fault', undefined, {
        loseResponses: 1,
      })
      await approve(cluster, url)
      expect(await settle(cluster, 5000)).toBe(0)
      expect(await paymentsOf(cluster, url)).toHaveLength(1)
    }))

  it('組織が応答しなければ、打ち切って 502 を返す', () =>
    withCluster(
      { ORG_TIMEOUT_MS: '200', ORG_RETRIES: '0' },
      async (cluster) => {
        const url = await createWaiting(cluster)
        await cluster.request('organization', 'POST', '/_fault', undefined, {
          delayMs: 10_000,
        })
        const reply = await approve(cluster, url)
        expect(reply.status).toBe(502)
        expect(reply.text).toContain('タイムアウト')
      },
    ))
})
