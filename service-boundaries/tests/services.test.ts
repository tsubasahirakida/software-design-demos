import { afterEach, describe, expect, it } from 'vitest'
import type { Cluster } from '../platform/cluster.js'
import {
  createDraft,
  sato,
  startByContext,
  suzuki,
} from '../scripts/by-context-setup.js'
import { startByNoun } from '../scripts/by-noun-setup.js'

let cluster: Cluster | undefined

afterEach(async () => {
  // テストが落ちても、子プロセスを残さない
  const result = await cluster?.shutdown()
  cluster = undefined
  if (result) expect(result.remaining).toBe(0)
})

async function submitted(c: Cluster) {
  const url = await createDraft(c, 1200)
  await c.request('expense', 'POST', `${url}/submit`, sato)
  await c.calls()
  return url
}

const targets = async (c: Cluster) => (await c.calls()).map((call) => call.to)

describe('境界づけられたコンテキストで分ける', () => {
  it('承認は、組織、通知、支払いを順に呼ぶ', async () => {
    cluster = await startByContext()
    const url = await submitted(cluster)
    const res = await cluster.request(
      'expense',
      'POST',
      `${url}/approve`,
      suzuki,
    )
    expect(res.status).toBe(200)
    expect(await targets(cluster)).toEqual([
      'organization',
      'notification',
      'payment',
    ])
  })

  it('支払いサービスは、形の違う出来事を受け付けない', async () => {
    cluster = await startByContext()
    const res = await cluster.request(
      'payment',
      'POST',
      '/payment-requests',
      undefined,
      { type: 'expense.report_approved', version: 2 },
    )
    expect(res.status).toBe(400)
  })

  it('通知が止まると、承認は 502 で、支払いの依頼も作られない', async () => {
    cluster = await startByContext()
    const url = await submitted(cluster)
    await cluster.stop('notification')
    const res = await cluster.request(
      'expense',
      'POST',
      `${url}/approve`,
      suzuki,
    )
    expect(res.status).toBe(502)
    const payments = await cluster.request('payment', 'GET', '/payments')
    expect(JSON.parse(payments.text)).toEqual([])
    const list = await cluster.request('expense', 'GET', '/reports')
    expect(JSON.parse(list.text)).toMatchObject([{ status: '承認済み' }])
  })
})

describe('名詞で分ける', () => {
  it('提出の確認と保存の間に、明細を消せてしまう', async () => {
    cluster = await startByNoun({ DELAY_AFTER_COUNT_MS: '300' })
    await cluster.request('report', 'POST', '/reports', sato)
    await cluster.request('item', 'POST', '/reports/1/items', sato, {
      amount: 1200,
    })
    const submitting = cluster.request(
      'report',
      'POST',
      '/reports/1/submit',
      sato,
    )
    await new Promise((resolve) => setTimeout(resolve, 100))
    await cluster.request('item', 'DELETE', '/reports/1/items/0', sato)
    expect((await submitting).status).toBe(200)
    const summary = await cluster.request(
      'item',
      'GET',
      '/reports/1/items/summary',
    )
    expect(JSON.parse(summary.text)).toEqual({ count: 0, totalYen: 0 })
  })
})
