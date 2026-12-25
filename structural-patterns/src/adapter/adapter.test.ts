// 同じ使い方を、2つのアダプタに通す
import { describe, expect, it } from 'vitest'
import { acmeNotifier } from './acme-notifier.js'
import { notifyApproved } from './approve.js'
import { postalNotifier } from './postal-notifier.js'
import { AcmeMailClient } from './vendor/acme-mail.js'
import { createPostal, PostalError } from './vendor/postal.js'

const report = { id: '1', applicantId: 'sato' }

describe('Adapter', () => {
  it('Acme の SDK に合わせる', () => {
    const client = new AcmeMailClient()
    notifyApproved(report, acmeNotifier(client))
    expect(client.requests[0]?.body).toBe('申請 1 が承認されました')
  })

  it('Postal の SDK に合わせる', () => {
    const postal = createPostal()
    notifyApproved(report, postalNotifier(postal))
    expect(postal.messages[0]?.text).toBe('申請 1 が承認されました')
  })

  it('Acme の戻り値の失敗は、例外になる', () => {
    const client = new AcmeMailClient()
    client.deliver = () => ({ status: 'refused', code: 42 })
    expect(() => notifyApproved(report, acmeNotifier(client))).toThrow(
      'code 42',
    )
  })

  it('Postal の例外は、自分の側の例外に変わる', () => {
    const postal = createPostal()
    postal.post = () => {
      throw new PostalError('宛先が不正です')
    }
    expect(() => notifyApproved(report, postalNotifier(postal))).toThrow(
      'メールを送れませんでした',
    )
  })
})
