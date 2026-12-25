import type { Cluster, Who } from '../platform/cluster.js'
import {
  createDraft,
  item,
  sato,
  startByContext,
  suzuki,
  takahashi,
} from './by-context-setup.js'
import { startByNoun } from './by-noun-setup.js'

let started = 0
let remaining = 0

async function withCluster(
  start: Promise<Cluster>,
  run: (cluster: Cluster) => Promise<void>,
) {
  const cluster = await start
  try {
    await run(cluster)
  } finally {
    const result = await cluster.shutdown()
    started += result.started
    remaining += result.remaining
  }
}

// ID は毎回変わるので、出力では短くする
const short = (text: string) =>
  text.replace(/([0-9a-f]{8})-[0-9a-f]{4}-[0-9a-f-]{22}/g, '$1')

// 要求を1つ送り、応答と、その間に起きたサービスどうしの呼び出しを出す
async function send(
  cluster: Cluster,
  service: string,
  method: string,
  path: string,
  who?: Who,
  body?: unknown,
) {
  const reply = await cluster.request(service, method, path, who, body)
  const actor = [who?.user, who?.role].filter(Boolean).join(', ')
  console.log(`${method} ${short(path)}${actor && ` (${actor})`} → ${service}`)
  console.log(`  -> ${reply.status} ${short(reply.text)}`)
  const calls = await cluster.calls()
  for (const c of calls) {
    console.log(
      `     呼び出し ${c.from} → ${c.to} ${c.method} ${short(c.path)}`,
    )
  }
  return { ...reply, calls: calls.length }
}

const counts: Record<string, Record<string, number>> = {}
const count = (op: string, split: string, calls: number) => {
  counts[op] = { ...counts[op], [split]: calls }
}

console.log('== by-context：4サービスで、申請から支払いまで ==')
await withCluster(startByContext(), async (cluster) => {
  const created = await send(cluster, 'expense', 'POST', '/reports', sato)
  const url = `/reports/${(JSON.parse(created.text) as { id: string }).id}`
  count('作成', 'by-context', created.calls)
  const add = await send(
    cluster,
    'expense',
    'POST',
    `${url}/items`,
    sato,
    item(120_000),
  )
  count('明細の追加', 'by-context', add.calls)
  const submit = await send(cluster, 'expense', 'POST', `${url}/submit`, sato)
  count('提出', 'by-context', submit.calls)
  const first = await send(cluster, 'expense', 'POST', `${url}/approve`, suzuki)
  count('承認（上長）', 'by-context', first.calls)
  await send(cluster, 'expense', 'GET', '/reports/pending')
  const second = await send(
    cluster,
    'expense',
    'POST',
    `${url}/approve`,
    takahashi,
  )
  count('承認（経理）', 'by-context', second.calls)
  await send(cluster, 'payment', 'POST', `${url}/pay`, takahashi)
  await send(cluster, 'expense', 'GET', '/reports')
  const sent = await cluster.request('notification', 'GET', '/notifications')
  console.log('通知サービスに届いた通知:')
  for (const line of JSON.parse(sent.text) as string[]) {
    console.log(`  ${short(line)}`)
  }
})

console.log('\n== by-noun：申請・明細・承認の3サービス ==')
await withCluster(startByNoun(), async (cluster) => {
  const created = await send(cluster, 'report', 'POST', '/reports', sato)
  const url = `/reports/${(JSON.parse(created.text) as { id: string }).id}`
  count('作成', 'by-noun', created.calls)
  const add = await send(
    cluster,
    'item',
    'POST',
    `${url}/items`,
    sato,
    item(120_000),
  )
  count('明細の追加', 'by-noun', add.calls)
  const submit = await send(cluster, 'report', 'POST', `${url}/submit`, sato)
  count('提出', 'by-noun', submit.calls)
  const first = await send(
    cluster,
    'approval',
    'POST',
    `${url}/approve`,
    suzuki,
  )
  count('承認（上長）', 'by-noun', first.calls)
  const second = await send(
    cluster,
    'approval',
    'POST',
    `${url}/approve`,
    takahashi,
  )
  count('承認（経理）', 'by-noun', second.calls)
  await send(cluster, 'report', 'GET', '/reports')
})

console.log('\n== 1操作で起きるプロセス間の呼び出しの数 ==')
for (const [op, byWay] of Object.entries(counts)) {
  console.log(
    `${op}: by-context ${byWay['by-context']} / by-noun ${byWay['by-noun']}`,
  )
}

console.log('\n== by-noun：提出の確認と保存の間に、明細を消す ==')
await withCluster(
  startByNoun({ DELAY_AFTER_COUNT_MS: '300' }),
  async (cluster) => {
    const created = await cluster.request('report', 'POST', '/reports', sato)
    const url = `/reports/${(JSON.parse(created.text) as { id: string }).id}`
    await cluster.request('item', 'POST', `${url}/items`, sato, item(1200))
    const submitting = cluster.request('report', 'POST', `${url}/submit`, sato)
    await new Promise((resolve) => setTimeout(resolve, 100))
    const deleted = await cluster.request(
      'item',
      'DELETE',
      `${url}/items/0`,
      sato,
    )
    console.log(`明細の削除: ${deleted.status} ${deleted.text}`)
    const submitted = await submitting
    console.log(`提出: ${submitted.status} ${submitted.text}`)
    const summary = await cluster.request('item', 'GET', `${url}/items/summary`)
    console.log(`提出済みの申請の明細: ${summary.text}`)
  },
)

console.log('\n== by-noun：申請サービスが経理の承認を知らない版のまま ==')
await withCluster(
  startByNoun({ REPORT_WITHOUT_ACCOUNTING: '1' }),
  async (cluster) => {
    const created = await cluster.request('report', 'POST', '/reports', sato)
    const url = `/reports/${(JSON.parse(created.text) as { id: string }).id}`
    await cluster.request('item', 'POST', `${url}/items`, sato, item(120_000))
    await cluster.request('report', 'POST', `${url}/submit`, sato)
    // ここまでの呼び出しの記録は捨てて、承認の分だけを出す
    await cluster.calls()
    await send(cluster, 'approval', 'POST', `${url}/approve`, suzuki)
  },
)

// 止める前に、提出前・承認待ち・承認済みの申請を1件ずつ用意する
async function stopExperiment(
  stopped: string,
  env: Record<string, string> = {},
) {
  await withCluster(startByContext(env), async (cluster) => {
    const draft = await createDraft(cluster, 1000)
    const waiting = await createDraft(cluster, 1000)
    await cluster.request('expense', 'POST', `${waiting}/submit`, sato)
    const approved = await createDraft(cluster, 1000)
    await cluster.request('expense', 'POST', `${approved}/submit`, sato)
    await cluster.request('expense', 'POST', `${approved}/approve`, suzuki)
    await cluster.stop(stopped)

    const results = []
    const submit = await cluster.request(
      'expense',
      'POST',
      `${draft}/submit`,
      sato,
    )
    results.push(`提出 ${submit.status}`)
    const approve = await cluster.request(
      'expense',
      'POST',
      `${waiting}/approve`,
      suzuki,
    )
    results.push(`承認 ${approve.status}`)
    const pay = await cluster.request(
      'payment',
      'POST',
      `${approved}/pay`,
      takahashi,
    )
    results.push(`支払い ${pay.status}`)
    const pending = await cluster.request('expense', 'GET', '/reports/pending')
    results.push(`承認待ちの一覧 ${pending.status}`)
    console.log(`${stopped} を停止: ${results.join(' / ')}`)

    const list = await cluster.request('expense', 'GET', '/reports')
    const rows = JSON.parse(list.text) as { id: string; status: string }[]
    const after = rows.find((r) => waiting.endsWith(r.id))
    const payments = await cluster.request('payment', 'GET', '/payments')
    const paid =
      payments.status === 0
        ? '確認できない'
        : (JSON.parse(payments.text) as { reportId: string }[]).some((p) =>
              waiting.endsWith(p.reportId),
            )
          ? 'ある'
          : 'ない'
    console.log(
      `  承認した申請の状態: ${after?.status} / その支払いの記録: ${paid}`,
    )
  })
}

console.log('\n== by-context：サービスを1つ止める（0 は接続できない） ==')
for (const name of ['notification', 'payment', 'organization']) {
  await stopExperiment(name)
}

console.log('\n== 同じ実験を、受け手の失敗を無視する設定で ==')
for (const name of ['notification', 'payment']) {
  await stopExperiment(name, { IGNORE_RECEIVER_FAILURES: '1' })
}

console.log(
  `\n起動したプロセス ${started} 個、残っているプロセス ${remaining} 個`,
)
