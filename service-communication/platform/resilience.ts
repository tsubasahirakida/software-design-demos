// リトライとサーキットブレーカー。どちらも Call を受けて Call を返す
// 仕組みを見るための版で、同時に進む呼び出しは考えていない。
// たとえばブレーカーは、開く前に始まった呼び出しの結果でも状態が変わる
import { RemoteError, type Call } from './call.js'

export type RetryOptions = {
  retries: number
  baseMs?: number
  capMs?: number
  random?: () => number
  sleep?: (ms: number) => Promise<void>
  onRetry?: (attempt: number, waitMs: number, error: RemoteError) => void
}

export function withRetry(
  call: Call,
  {
    retries,
    baseMs = 100,
    capMs = 1000,
    random = Math.random,
    sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
    onRetry,
  }: RetryOptions,
): Call {
  return async (to, method, path, body) => {
    for (let attempt = 0; ; attempt++) {
      try {
        return await call(to, method, path, body)
      } catch (error) {
        const giveUp =
          attempt >= retries ||
          !(error instanceof RemoteError && error.retryable)
        if (giveUp) throw error
        // 0 から、倍々に伸びる上限までの間で、乱数で待つ
        const wait = Math.floor(
          random() * Math.min(capMs, baseMs * 2 ** attempt),
        )
        onRetry?.(attempt + 1, wait, error)
        await sleep(wait)
      }
    }
  }
}

export type BreakerState = 'closed' | 'open' | 'half-open'

export type BreakerOptions = {
  threshold: number
  resetMs: number
  now?: () => number
  onChange?: (from: BreakerState, to: BreakerState) => void
}

// 呼ぶ相手ごとに1つ作る
export function withCircuitBreaker(
  call: Call,
  { threshold, resetMs, now = Date.now, onChange }: BreakerOptions,
): Call {
  let state: BreakerState = 'closed'
  let failures = 0
  let openedAt = 0

  function change(next: BreakerState) {
    if (next === state) return
    onChange?.(state, next)
    state = next
  }

  return async (to, method, path, body) => {
    // この呼び出しが、直ったかを試す1回かどうか
    let probing = false
    if (state === 'open' && now() - openedAt >= resetMs) {
      change('half-open')
      probing = true
    } else if (state !== 'closed') {
      // 開いている間と、試しの1回の結果を待つ間は、呼ばずに失敗させる
      throw new RemoteError(to, '遮断中', false)
    }
    try {
      const result = await call(to, method, path, body)
      failures = 0
      change('closed')
      return result
    } catch (error) {
      // 4xx は相手が正しく断っただけなので、数えない
      if (error instanceof RemoteError && !error.retryable) {
        failures = 0
        change('closed')
        throw error
      }
      failures++
      if (probing || failures >= threshold) {
        openedAt = now()
        change('open')
      }
      throw error
    }
  }
}
