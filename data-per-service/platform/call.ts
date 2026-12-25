// サービスから別のサービスを呼ぶ。呼んだ記録を残して、あとで数える
import { urlOf } from './registry.js'

export type CallRecord = {
  from: string
  to: string
  method: string
  path: string
  at: number
}

export class RemoteError extends Error {
  readonly service: string
  // 送り直せば成功するかもしれない失敗か
  readonly retryable: boolean

  constructor(service: string, detail: string, retryable: boolean) {
    super(`${service} を呼べません（${detail}）`)
    this.service = service
    this.retryable = retryable
  }
}

let records: CallRecord[] = []

// たまった記録を渡して、空にする
export function drainCalls(): CallRecord[] {
  const drained = records
  records = []
  return drained
}

export type Call = (
  to: string,
  method: 'GET' | 'POST',
  path: string,
  body?: unknown,
) => Promise<unknown>

// timeoutMs が 0 なら、打ち切りを指定しない
export function createCaller(from: string, timeoutMs = 0): Call {
  return async (to, method, path, body) => {
    // プロセスをまたいで並べ替えるので、ミリ秒より細かい時刻を残す
    const at = performance.timeOrigin + performance.now()
    records.push({ from, to, method, path, at })
    let response: Response
    try {
      response = await fetch(`${urlOf(to)}${path}`, {
        method,
        headers: { 'content-type': 'application/json' },
        body: body === undefined ? null : JSON.stringify(body),
        signal: timeoutMs > 0 ? AbortSignal.timeout(timeoutMs) : null,
      })
      if (response.ok) return await response.json()
    } catch (error) {
      const timedOut = error instanceof Error && error.name === 'TimeoutError'
      throw new RemoteError(
        to,
        timedOut ? 'タイムアウト' : '接続できません',
        true,
      )
    }
    // 4xx は、同じ要求を送り直しても変わらない
    throw new RemoteError(to, `HTTP ${response.status}`, response.status >= 500)
  }
}
