import { describe, expect, it } from 'vitest'
import { buildApp as byFeature } from '../by-feature/main.js'
import { buildApp as byLayer } from '../by-layer/main.js'
import { applicant, approvalTrace, manager, post } from '../scripts/scenario.js'

describe.each([
  ['層で分けた版', byLayer],
  ['機能で分けた版', byFeature],
] as const)('%s', (_, buildApp) => {
  it('申請を承認し、支払う', async () => {
    const app = buildApp()
    const trace = await approvalTrace((path, init) => app.request(path, init))
    expect(trace.map(({ status }) => status)).toEqual([
      201, 201, 200, 403, 200, 200, 200,
    ])
    expect(trace.at(-1)?.body).toEqual(
      '[{"id":"1","applicantId":"sato","status":"支払い済み","total":1200}]',
    )
  })

  it('差し戻しから下書きに戻せる', async () => {
    const app = buildApp()
    await app.request('/reports', post(applicant))
    await app.request(
      '/reports/1/items',
      post(applicant, {
        date: '2026-12-01',
        category: 'transport',
        amount: 1200,
        memo: '',
      }),
    )
    expect(
      (await app.request('/reports/1/submit', post(applicant))).status,
    ).toBe(200)
    expect(
      (
        await app.request(
          '/reports/1/reject',
          post(manager, { reason: '領収書' }),
        )
      ).status,
    ).toBe(200)
    const reopened = await app.request('/reports/1/reopen', post(applicant))
    expect(reopened.status).toBe(200)
    expect(await reopened.text()).toBe('{"status":"draft"}')
  })
})
