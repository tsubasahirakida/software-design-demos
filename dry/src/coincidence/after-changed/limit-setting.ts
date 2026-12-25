import { err, ok, type Result } from '../../result.js'

// 費目ごとの上限額の設定値。0 は「上限なし」
export function parseLimitSetting(
  value: number,
): Result<number, 'not_integer' | 'too_small'> {
  if (!Number.isInteger(value)) return err('not_integer')
  if (value < 0) return err('too_small')
  return ok(value)
}
