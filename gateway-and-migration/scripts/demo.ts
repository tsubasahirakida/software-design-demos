import type { Cluster } from '../platform/cluster.js'
import { hideIds, scenario } from './scenario.js'
import {
  approved,
  call,
  start,
  switchTo,
  takahashi,
  sato,
  suzuki,
  type Stage,
} from './setup.js'

let started = 0
let remaining = 0

async function withCluster(
  stage: Stage,
  run: (cluster: Cluster) => Promise<void>,
) {
  const cluster = await start(stage)
  try {
    await run(cluster)
  } finally {
    const result = await cluster.shutdown()
    started += result.started
    remaining += result.remaining
  }
}

const results: Awaited<ReturnType<typeof scenario>>[] = []
for (const stage of [0, 1, 2] as const) {
  await withCluster(stage, async (cluster) => {
    results.push(await scenario(cluster))
  })
}
const [base, ...others] = results

console.log('== 1. 段階0の出力（クライアントから見えるもの） ==')
for (const { line } of base!.steps) console.log(line)
console.log('モノリスが書き留めた行:')
for (const line of base!.notes) console.log(`  ${line}`)

console.log('\n== 2. 段階1と2は、段階0と同じ出力か ==')
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
for (const [i, result] of others.entries()) {
  const lines = same(
    result.steps.map((s) => s.line),
    base!.steps.map((s) => s.line),
  )
  console.log(
    `段階${i + 1}: 応答 ${lines ? '同じ' : '違う'} / 通知と監査 ${same(result.notes, base!.notes) ? '同じ' : '違う'}`,
  )
}

console.log('\n== 3. どのプロセスが処理したか（段階0 / 1 / 2） ==')
for (const [i, step] of base!.steps.entries()) {
  const request = step.line.split(' -> ')[0]!
  const by = results.map((r) => r.steps[i]!.servedBy.padEnd(8)).join(' / ')
  console.log(`${by}  ${request}`)
}

const short = (status: number, text: string) => `${status} ${hideIds(text)}`

const pay = async (cluster: Cluster, label: string, url: string) => {
  const reply = await call(cluster, 'POST', `${url}/pay`, takahashi)
  console.log(
    `  ${label} -> ${short(reply.status, reply.text)}（${reply.servedBy}）`,
  )
}

console.log('\n== 4. 段階1では、承認の直後に支払うと間に合わないことがある ==')
await withCluster(1, async (cluster) => {
  const url = await approved(cluster)
  await cluster.stop('broker')
  const next = await call(cluster, 'POST', '/reports', sato)
  const nextUrl = `/reports/${(JSON.parse(next.text) as { id: string }).id}`
  await call(cluster, 'POST', `${nextUrl}/items`, sato, {
    date: '2026-12-02',
    category: 'transport',
    amount: 1200,
    memo: '',
  })
  await call(cluster, 'POST', `${nextUrl}/submit`, sato)
  await call(cluster, 'POST', `${nextUrl}/approve`, suzuki)
  console.log('仲介役が止まっている（知らせが届かない状態）')
  await pay(cluster, '届いていた申請の支払い', url)
  await pay(cluster, '承認したばかりの申請の支払い', nextUrl)
})

console.log('\n== 5. 段階を行き来する ==')
await withCluster(0, async (cluster) => {
  const c = await approved(cluster)
  console.log('段階0で申請 C を承認')
  await switchTo(cluster, 1)
  console.log('段階1に切り替え')
  await pay(cluster, 'C の支払い', c)
  const d = await approved(cluster)
  console.log('段階1で申請 D を承認')
  await switchTo(cluster, 0)
  console.log('段階0に戻す')
  await pay(cluster, 'D の支払い', d)
  await pay(cluster, 'C の支払い', c)
  await switchTo(cluster, 1)
  console.log('もう一度、段階1へ')
  await pay(cluster, 'D の支払い', d)
})

console.log('\n== 6. Gateway での合成と、支払いの停止 ==')
await withCluster(2, async (cluster) => {
  const url = await approved(cluster)
  const show = async (label: string, method: 'GET' | 'POST', path: string) => {
    const reply = await call(cluster, method, path, takahashi)
    console.log(`  ${label} -> ${short(reply.status, reply.text)}`)
  }
  await show('詳細', 'GET', `${url}/detail`)
  await cluster.stop('payment')
  console.log('支払いを停止')
  await show('詳細', 'GET', `${url}/detail`)
  await show('支払い', 'POST', `${url}/pay`)
  await show('内部の口を外から呼ぶ', 'POST', '/events/payment-completed')
})

console.log(
  `\n起動したプロセス ${started} 個、残っているプロセス ${remaining} 個`,
)
