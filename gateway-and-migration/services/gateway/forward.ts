// 後ろのサービスへ中継する。第40章と同じく、打ち切りを付ける
import type { Context } from 'hono'
import { urlOf } from '../../platform/registry.js'

export type Upstream = 'monolith' | 'payment'

// 後ろへ渡すヘッダ。本物は、ここで認証して、利用者の情報を自分で付け直す
const PASS = ['content-type', 'x-user-id', 'x-role']

export function headersOf(c: Context): Record<string, string> {
  return Object.fromEntries(
    PASS.flatMap((name) => {
      const value = c.req.header(name)
      return value === undefined ? [] : [[name, value]]
    }),
  )
}

export const callUpstream = (
  upstream: Upstream,
  path: string,
  init: RequestInit,
  timeoutMs = 2000,
) =>
  fetch(`${urlOf(upstream)}${path}`, {
    ...init,
    signal: AbortSignal.timeout(timeoutMs),
  })

export const forwardTo = (upstream: Upstream) => async (c: Context) => {
  const { pathname, search } = new URL(c.req.url)
  const { method } = c.req
  try {
    const response = await callUpstream(upstream, pathname + search, {
      method,
      headers: headersOf(c),
      body: method === 'GET' ? null : await c.req.text(),
    })
    return new Response(await response.text(), {
      status: response.status,
      headers: {
        'content-type': response.headers.get('content-type') ?? 'text/plain',
        // どこが処理したかを見せるためのヘッダ（デモ用）
        'x-served-by': upstream,
      },
    })
  } catch (error) {
    const timedOut = error instanceof Error && error.name === 'TimeoutError'
    return c.json({ error: `${upstream} を呼べません` }, timedOut ? 504 : 502, {
      'x-served-by': 'gateway',
    })
  }
}
