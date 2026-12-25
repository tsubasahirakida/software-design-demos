import { err, ok, type Result } from '../../result.js'

// 明細の金額
export function parseItemAmount(
  value: number,
): Result<number, 'not_integer' | 'too_small' | 'too_large'> {
  if (!Number.isInteger(value)) return err('not_integer')
  if (value < 1) return err('too_small')
  if (value > 1_000_000) return err('too_large')
  return ok(value)
}
