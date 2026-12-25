import { describe, expect, it } from 'vitest'
import { hire, transfer } from './organization.js'

describe('組織', () => {
  it('社員を別の部署に異動させると、所属が変わる', () => {
    const sato = hire({
      id: 'sato',
      name: '佐藤',
      departmentId: 'sales',
      rank: 1,
    })
    expect(transfer(sato, 'planning').departmentId).toBe('planning')
  })
})
