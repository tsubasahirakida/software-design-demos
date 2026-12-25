import { describe, expect, it } from 'vitest'
import type { Cluster } from '../platform/cluster.js'
import {
  approve,
  createWaiting,
  notifications,
  pay,
  paymentsOf,
  query,
  restart,
  settle,
  start,
  statusOf,
  tanaka,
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

async function crashOnApprove(env: Record<string, string>) {
  let result = { status: '', payments: 0 }
  await withCluster(env, async (cluster) => {
    const url = await createWaiting(cluster)
    await approve(cluster, url)
    await restart(cluster, 'expense', { OUTBOX: env.OUTBOX ?? '1' })
    await settle(cluster)
    result = {
      status: await statusOf(cluster, url),
      payments: (await paymentsOf(cluster, url)).length,
    }
  })
  return result
}

const before = { CRASH_BEFORE_SEND: 'expense.report_approved' }
const after = { CRASH_AFTER_SEND: 'expense.report_approved' }

describe('Outbox', () => {
  it('直接送ると、落ちた出来事は失われる', async () => {
    expect(await crashOnApprove({ ...before, OUTBOX: '0' })).toEqual({
      status: '承認済み',
      payments: 0,
    })
  })

  it('Outbox があれば、起動し直したあとに届く', async () => {
    expect((await crashOnApprove(before)).payments).toBe(1)
  })

  it('2回送られても、冪等な受け手は1件', async () => {
    expect((await crashOnApprove(after)).payments).toBe(1)
  })

  it('冪等でない受け手は2件になる', async () => {
    const result = await crashOnApprove({ ...after, IDEMPOTENT: '0' })
    expect(result.payments).toBe(2)
  })

  it('社員の変更も、送る前に落ちたあとで写しに届く', () =>
    withCluster({}, async (cluster) => {
      const topic = 'organization.employee_changed'
      await cluster.stop('organization')
      await restart(cluster, 'organization', { CRASH_BEFORE_SEND: topic })
      await cluster.request(
        'organization',
        'POST',
        '/employees/sato',
        undefined,
        {
          name: '山本',
        },
      )
      await restart(cluster, 'organization')
      await settle(cluster)
      expect(
        query(
          cluster,
          'expense',
          "SELECT name FROM expense_employee_copies WHERE id = 'sato'",
        ),
      ).toEqual([{ name: '山本' }])
    }))
})

describe.each(['choreography', 'orchestration'])('Saga（%s）', (saga) => {
  const env = { SAGA: saga, BANK_REJECTS: 'tanaka' }

  async function fail(cluster: Cluster) {
    const url = await createWaiting(cluster, tanaka)
    await approve(cluster, url)
    await settle(cluster)
    await pay(cluster, url)
    await settle(cluster)
    return url
  }

  it('振込に失敗すると、差し戻しになって申請者に届く', () =>
    withCluster(env, async (cluster) => {
      const url = await fail(cluster)
      expect(await statusOf(cluster, url)).toBe('差し戻し')
      const sent = await notifications(cluster)
      expect(sent.at(-1)).toContain('承認を取り消して差し戻しました')
    }))

  it('出し直して承認したあとに、古い失敗が届いても取り消さない', () =>
    withCluster(env, async (cluster) => {
      const url = await fail(cluster)
      const reportId = url.split('/').at(-1)
      for (const action of ['reopen', 'submit']) {
        await cluster.request('expense', 'POST', `${url}/${action}`, tanaka)
      }
      await approve(cluster, url)
      await settle(cluster)
      const again = await cluster.request(
        'expense',
        'POST',
        '/events/payment-failed',
        undefined,
        {
          type: 'payment.failed',
          version: 1,
          eventId: 'payment/1/failed',
          reportId,
          reason: 'transfer_rejected',
        },
      )
      expect(again.status).toBe(200)
      expect(await statusOf(cluster, url)).toBe('承認済み')
      // 失敗した支払いは残り、出し直した分の支払いが新しくできる
      expect((await paymentsOf(cluster, url)).map((p) => p.status)).toEqual([
        'failed',
        'requested',
      ])
    }))
})
