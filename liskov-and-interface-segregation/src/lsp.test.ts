import { describe, expect, it } from 'vitest'
import { contract, violations } from './lsp/notifier-contract.js'
import { afterSubjects, typesOnlySubjects } from './lsp/subjects.js'

// 契約テスト：同じ検査を、すべての実装にかける
describe.each(afterSubjects)('%s は約束を守る', (_name, create) => {
  it.each(contract)('$rule', ({ holds }) => {
    expect(holds(create())).toBe(true)
  })
})

describe('型だけ合わせた版', () => {
  it('型検査は通るが、約束は守れていない', () => {
    const broken = typesOnlySubjects.map(([name, create]) => [
      name,
      violations(create),
    ])
    const unreachable = '届けられない相手には、例外を投げず失敗を返す'
    const long = '長い文面でも、例外を投げず全文を届ける'
    expect(broken).toEqual([
      ['MailNotifier', [unreachable]],
      ['ChatNotifier', [unreachable]],
      ['SmsNotifier', [unreachable, long]],
    ])
  })
})
