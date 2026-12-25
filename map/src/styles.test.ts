import { describe, expect, it } from 'vitest'
import { approve, ExpenseReport } from './styles.js'

describe('関数で書いてもクラスで書いても、ルールは同じ', () => {
  it('別の人なら承認できる', () => {
    const report = { applicantId: 'sato', status: 'submitted' } as const
    expect(approve(report, 'suzuki').status).toBe('approved')

    const object = new ExpenseReport('sato')
    object.approve('suzuki')
    expect(object.status).toBe('approved')
  })

  it('本人は承認できない', () => {
    const report = { applicantId: 'sato', status: 'submitted' } as const
    expect(() => approve(report, 'sato')).toThrow('本人は承認できません')
    expect(() => new ExpenseReport('sato').approve('sato')).toThrow(
      '本人は承認できません',
    )
  })
})
