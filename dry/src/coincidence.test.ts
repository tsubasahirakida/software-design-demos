import { describe, expect, it } from 'vitest'
import { parseItemAmount as amountAfter } from './coincidence/after-changed/item-amount.js'
import { parseLimitSetting as limitAfter } from './coincidence/after-changed/limit-setting.js'
import * as before from './coincidence/before-changed/parse.js'
import { err, ok } from './result.js'

describe.each([
  ['まとめた版', before.parseItemAmount, before.parseLimitSetting],
  ['別々の版', amountAfter, limitAfter],
])('%s', (_name, parseItemAmount, parseLimitSetting) => {
  it('明細の金額は1円から100万円まで', () => {
    expect(parseItemAmount(0)).toEqual(err('too_small'))
    expect(parseItemAmount(1_000_000)).toEqual(ok(1_000_000))
    expect(parseItemAmount(1_000_001)).toEqual(err('too_large'))
  })

  it('上限額の設定は0以上。100万円を超えてもよい', () => {
    expect(parseLimitSetting(0)).toEqual(ok(0))
    expect(parseLimitSetting(-1)).toEqual(err('too_small'))
    expect(parseLimitSetting(2_000_000)).toEqual(ok(2_000_000))
  })
})
