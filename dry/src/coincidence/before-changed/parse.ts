import { validatePositiveInt } from './validate.js'

// 明細の金額
export const parseItemAmount = (value: number) =>
  validatePositiveInt(value, { max: 1_000_000 })

// 費目ごとの上限額の設定値
export const parseLimitSetting = (value: number) =>
  validatePositiveInt(value, { allowZero: true })
