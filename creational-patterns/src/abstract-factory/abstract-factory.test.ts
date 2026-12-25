// 同じテストを、クラスの版と関数の版の両方に通す
import { describe, expect, it } from 'vitest'
import { setup } from './approve.js'
import { TestInfrastructure } from './class-version.js'
import { testing } from './function-version.js'

const versions = [
  [
    'クラスの版',
    () => {
      const infrastructure = new TestInfrastructure()
      return { app: setup(infrastructure), sent: infrastructure.sent }
    },
  ],
  [
    '関数の版',
    () => {
      const sent: string[] = []
      return { app: setup(testing(sent)), sent }
    },
  ],
] as const

describe.each(versions)('Abstract Factory（%s）', (_name, create) => {
  it('テスト用の組では、保存も通知も手元に残る', () => {
    const { app, sent } = create()
    app.store.save({ id: '1', applicantId: 'sato', status: 'submitted' })

    expect(app.approve('1', 'suzuki').ok).toBe(true)
    expect(app.store.find('1')?.status).toBe('approved')
    expect(sent).toEqual(['sato: 申請 1 が承認されました'])
  })
})
