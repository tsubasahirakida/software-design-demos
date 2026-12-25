import { describe, expect, it } from 'vitest'
import { cachingRepository, createRepository } from './repository.js'

describe('cachingRepository', () => {
  it('2回目以降は、本体を呼ばない', () => {
    const inner = createRepository()
    const repository = cachingRepository(inner)
    repository.save({ id: '1', status: 'submitted' })

    repository.findById('1')
    repository.findById('1')
    repository.findById('1')

    expect(inner.readCount()).toBe(1)
  })

  it('Proxy を通して保存すると、次は新しい値になる', () => {
    const repository = cachingRepository(createRepository())
    repository.save({ id: '1', status: 'submitted' })
    repository.findById('1')
    repository.save({ id: '1', status: 'approved' })

    expect(repository.findById('1')?.status).toBe('approved')
  })

  it('本体を直接更新すると、古い値が返る', () => {
    const inner = createRepository()
    const repository = cachingRepository(inner)
    repository.save({ id: '1', status: 'submitted' })
    repository.findById('1')
    inner.save({ id: '1', status: 'approved' })

    expect(repository.findById('1')?.status).toBe('submitted')
  })
})
