import { err, ok, type Result } from '../../result.js'

// 費目ごとの上限額の設定値
export function parseLimitSetting(
  value: number,
): Result<number, 'not_integer' | 'too_small'> {
  if (!Number.isInteger(value)) return err('not_integer')
  if (value < 1) return err('too_small')
  return ok(value)
}
