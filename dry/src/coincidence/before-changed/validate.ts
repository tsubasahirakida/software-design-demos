import { err, ok, type Result } from '../../result.js'

export type ValidationError = 'not_integer' | 'too_small' | 'too_large'

// 呼ぶ側ごとの違いが、引数になって集まっていく
export function validatePositiveInt(
  value: number,
  options: { max?: number; allowZero?: boolean } = {},
): Result<number, ValidationError> {
  if (!Number.isInteger(value)) return err('not_integer')
  const min = options.allowZero ? 0 : 1
  if (value < min) return err('too_small')
  if (options.max !== undefined && value > options.max) {
    return err('too_large')
  }
  return ok(value)
}
