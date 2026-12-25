import { describe, expect, it } from 'vitest'
import {
  AmountPolicy,
  byAmount,
  byCategory,
  LodgingPolicy,
  nextRoute,
  routeWithPolicy,
} from './route.js'

const lodging = { total: 20_000, categories: ['lodging'] }

describe('Strategy', () => {
  it('クラスの版と関数の版は、同じ結果になる', () => {
    expect(routeWithPolicy(lodging, new AmountPolicy())).toEqual(
      nextRoute(lodging, byAmount),
    )
    expect(routeWithPolicy(lodging, new LodgingPolicy())).toEqual(
      nextRoute(lodging, byCategory),
    )
  })

  it('決め方を替えると、経路が変わる', () => {
    expect(nextRoute(lodging, byAmount)).toEqual(['manager'])
    expect(nextRoute(lodging, byCategory)).toEqual(['manager', 'accounting'])
  })
})
