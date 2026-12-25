import { err, ok, type Result } from '../../result.js'

export type ValidationError = 'not_integer' | 'too_small'

// 「1以上の整数」という形が同じなので、1つにまとめた
export function validatePositiveInt(
  value: number,
): Result<number, ValidationError> {
  if (!Number.isInteger(value)) return err('not_integer')
  if (value < 1) return err('too_small')
  return ok(value)
}
