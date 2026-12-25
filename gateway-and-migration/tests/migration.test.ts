import { describe, expect, it } from 'vitest'
import type { Cluster } from '../platform/cluster.js'
import { scenario } from '../scripts/scenario.js'
import {
  approved,
  call,
  start,
  switchTo,
  takahashi,
  type Stage,
} from '../scripts/setup.js'

async function withCluster<T>(
  stage: Stage,
  run: (cluster: Cluster) => Promise<T>,
): Promise<T> {
  const cluster = await start(stage)
  try {
    return await run(cluster)
  } finally {
    await cluster.shutdown()
  }
}

const visible = async (stage: Stage) => {
  const { steps, notes } = await withCluster(stage, scenario)
  return { lines: steps.map((s) => s.line), notes }
}

const pay = (cluster: Cluster, url: string) =>
  call(cluster, 'POST', `${url}/pay`, takahashi)

describe('段階を追った移行', () => {
  it('どの段階でも、クライアントから見える結果は同じ', async () => {
    const base = await visible(0)
    expect(base.lines.at(-1)).toContain('"payment":"completed"')
    expect(await visible(1)).toEqual(base)
    expect(await visible(2)).toEqual(base)
  })

  it('戻すと、新しいほうで作った支払いは古いほうから見えない', () =>
    withCluster(1, async (cluster) => {
      const url = await approved(cluster)
      await switchTo(cluster, 0)
      expect((await pay(cluster, url)).status).toBe(409)
      await switchTo(cluster, 1)
      expect((await pay(cluster, url)).status).toBe(200)
    }))

  it('内部の受け口は、Gateway の外に出ない', () =>
    withCluster(1, async (cluster) => {
      const reply = await call(
        cluster,
        'POST',
        '/events/payment-completed',
        takahashi,
      )
      expect(reply.status).toBe(404)
    }))

  it('支払いが止まっても、申請の詳細は返る', () =>
    withCluster(2, async (cluster) => {
      const url = await approved(cluster)
      await cluster.stop('payment')
      const reply = await call(cluster, 'GET', `${url}/detail`, takahashi)
      expect(reply.status).toBe(200)
      expect(reply.text).toContain('"paymentUnavailable":true')
      expect((await pay(cluster, url)).status).toBe(502)
    }))
})
