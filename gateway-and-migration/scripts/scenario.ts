// どの段階でも同じ要求の列を送り、クライアントから見える結果を集める
import type { Cluster, Who } from '../platform/cluster.js'
import { call, sato, settle, suzuki, takahashi } from './setup.js'

export type Step = { line: string; servedBy: string }

// ID は毎回変わるので、置き換える
export const hideIds = (text: string) =>
  text.replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f-]{22}/g, '<id>')

export async function scenario(cluster: Cluster) {
  const steps: Step[] = []
  const send = async (
    method: 'GET' | 'POST',
    path: string,
    who: Who,
    body?: unknown,
  ) => {
    const reply = await call(cluster, method, path, who, body)
    steps.push({
      line: hideIds(`${method} ${path} -> ${reply.status} ${reply.text}`),
      servedBy: reply.servedBy ?? '',
    })
    return reply.text
  }

  const created = await send('POST', '/reports', sato)
  const id = (JSON.parse(created) as { id: string }).id
  const url = `/reports/${id}`
  await send('POST', `${url}/items`, sato, {
    date: '2026-12-02',
    category: 'transport',
    amount: 1200,
    memo: '',
  })
  await send('POST', `${url}/submit`, sato)
  await send('POST', `${url}/approve`, suzuki)
  // 支払いが別のサービスになると、届くまで少しかかる
  await settle(cluster)
  await send('POST', `${url}/pay`, sato)
  await send('POST', `${url}/pay`, takahashi)
  await settle(cluster)
  await send('GET', '/payments', takahashi)
  await send('GET', '/reports', takahashi)
  await send('GET', `${url}/detail`, takahashi)

  // モノリスが書き留めた、通知と監査の行
  const notes = (await cluster.notes('monolith')).map(hideIds)
  return { steps, notes }
}
