import { describe, expect, it } from 'vitest'
import { AcmeMailClient, acmeNotifier } from './adapter.js'
import { withLogging } from './decorator.js'
import { allItems } from './iterator.js'
import { createClientConfig } from './options.js'
import { label } from './state.js'
import { byAmount, byCategory } from './strategy.js'

const lodging = { total: 20_000, categories: ['lodging'] }

describe('TypeScript の形', () => {
  it('Strategy', () => {
    expect(byAmount(lodging)).toEqual(['manager'])
    expect(byCategory(lodging)).toEqual(['manager', 'accounting'])
  })

  it('Decorator', () => {
    const lines: string[] = []
    const send = withLogging(
      (to, message) => void lines.push(`本体: ${to} ${message}`),
      (line) => void lines.push(line),
    )
    send('sato', '承認')
    expect(lines).toEqual(['送信: sato', '本体: sato 承認'])
  })

  it('Adapter', () => {
    const client = new AcmeMailClient()
    acmeNotifier(client).send('sato', '承認')
    expect(client.delivered).toEqual(['sato@example.com: 承認'])
  })

  it('Iterator', () => {
    const items = [...allItems([{ id: '1', amounts: [1200, 800] }])]
    expect(items).toEqual([
      ['1', 1200],
      ['1', 800],
    ])
  })

  it('省略できる設定', () => {
    expect(createClientConfig({ prefix: '[経費]' })).toEqual({
      attempts: 1,
      prefix: '[経費]',
    })
  })

  it('State', () => {
    expect(label({ status: 'rejected', reason: '領収書がない' })).toBe(
      '差し戻し: 領収書がない',
    )
  })
})
