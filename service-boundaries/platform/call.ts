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

  constructor(service: string, detail: string) {
    super(`${service} を呼べません（${detail}）`)
    this.service = service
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
  method: 'GET' | 'POST' | 'PUT' | 'DELETE',
  path: string,
  body?: unknown,
) => Promise<unknown>

export function createCaller(from: string): Call {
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
      })
    } catch {
      throw new RemoteError(to, '接続できません')
    }
    if (!response.ok) throw new RemoteError(to, `HTTP ${response.status}`)
    return response.json()
  }
}
