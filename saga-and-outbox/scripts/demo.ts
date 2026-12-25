import type { Cluster } from '../platform/cluster.js'
import {
  approve,
  createWaiting,
  notifications,
  pay,
  paymentsOf,
  query,
  restart,
  settle,
  start,
  statusOf,
  tanaka,
} from './setup.js'

let started = 0
let remaining = 0

async function withCluster(
  env: Record<string, string>,
  run: (cluster: Cluster) => Promise<void>,
) {
  const cluster = await start(env)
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

function printOutbox(cluster: Cluster) {
  const rows = query(
    cluster,
    'expense',
    'SELECT id, topic, sent FROM expense_outbox ORDER BY id',
  )
  for (const row of rows) {
    const state = Number(row.sent) === 1 ? '送信済み' : '未送信'
    console.log(`    ${Number(row.id)} ${state} ${String(row.topic)}`)
  }
}

const report = async (cluster: Cluster, url: string) => {
  const sent = await notifications(cluster)
  const approvedNotice = sent.filter((line) => line.includes('承認されました'))
  console.log(
    `  申請の状態: ${await statusOf(cluster, url)} / 支払いの記録: ${(await paymentsOf(cluster, url)).length}件 / 「承認されました」の通知: ${approvedNotice.length}件`,
  )
}

// 承認を送り、経費申請のプロセスが落ちるのを待って、起動し直す
async function approveAndCrash(cluster: Cluster, url: string, env = {}) {
  const reply = await approve(cluster, url)
  console.log(`  承認 -> ${reply.status} ${short(reply.text)}`)
  await cluster.exited('expense')
  console.log('  経費申請のプロセスが落ちた')
  return () => restart(cluster, 'expense', env)
}

const CRASH_BEFORE = { CRASH_BEFORE_SEND: 'expense.report_approved' }

console.log('== 1. 二重書き込み：保存したあと、送る前に落ちる ==')
await withCluster({ ...CRASH_BEFORE, OUTBOX: '0' }, async (cluster) => {
  const url = await createWaiting(cluster)
  const again = await approveAndCrash(cluster, url, { OUTBOX: '0' })
  await again()
  await settle(cluster)
  await report(cluster, url)
})

console.log('\n== 2. Outbox：同じ場所で落ちる ==')
await withCluster(CRASH_BEFORE, async (cluster) => {
  const url = await createWaiting(cluster)
  const again = await approveAndCrash(cluster, url)
  console.log('  落ちた直後の expense_outbox:')
  printOutbox(cluster)
  await again()
  await settle(cluster)
  console.log('  起動し直したあとの expense_outbox:')
  printOutbox(cluster)
  await report(cluster, url)
})

console.log('\n== 3. 重複：送ったあと、印を付ける前に落ちる ==')
for (const idempotent of ['0', '1']) {
  const env = {
    CRASH_AFTER_SEND: 'expense.report_approved',
    IDEMPOTENT: idempotent,
  }
  await withCluster(env, async (cluster) => {
    console.log(`支払いを冪等にする: ${idempotent === '1' ? 'はい' : 'いいえ'}`)
    const url = await createWaiting(cluster)
    const again = await approveAndCrash(cluster, url)
    await again()
    await settle(cluster)
    await report(cluster, url)
    const rows = query(
      cluster,
      'payment',
      'SELECT * FROM payment_processed_events',
    )
    console.log(
      `  payment_processed_events: ${rows.map((r) => short(String(r.event_id))).join(', ')}`,
    )
  })
}

async function failingPayment(cluster: Cluster) {
  const url = await createWaiting(cluster, tanaka)
  await approve(cluster, url)
  await settle(cluster)
  await cluster.calls()
  const reply = await pay(cluster, url)
  console.log(`  支払い -> ${reply.status} ${reply.text}`)
  console.log(`  直後の申請の状態: ${await statusOf(cluster, url)}`)
  await settle(cluster)
  console.log(`  届いたあとの申請の状態: ${await statusOf(cluster, url)}`)
  return url
}

const bank = { BANK_REJECTS: 'tanaka', BROKER_INTERVAL_MS: '500' }

async function flowCalls(cluster: Cluster) {
  const calls = await cluster.calls()
  for (const c of calls) {
    if (c.from !== 'broker' || c.to === 'notification') continue
    console.log(`    仲介役 → ${c.to} ${c.path}`)
  }
}

console.log('\n== 4. Saga（コレオグラフィ）：振込が失敗する ==')
await withCluster(bank, async (cluster) => {
  const url = await failingPayment(cluster)
  for (const line of await notifications(cluster)) {
    console.log(`  ${short(line)}`)
  }
  const reopen = await cluster.request(
    'expense',
    'POST',
    `${url}/reopen`,
    tanaka,
  )
  console.log(`  下書きに戻す -> ${reopen.status} ${reopen.text}`)
})

console.log('\n== 5. 同じ流れを、2つの進め方で ==')
for (const saga of ['choreography', 'orchestration']) {
  await withCluster({ ...bank, SAGA: saga }, async (cluster) => {
    console.log(
      saga === 'orchestration' ? 'オーケストレーション' : 'コレオグラフィ',
    )
    const url = await createWaiting(cluster, tanaka)
    await cluster.calls()
    await approve(cluster, url)
    await settle(cluster)
    await pay(cluster, url)
    await settle(cluster)
    await flowCalls(cluster)
    console.log(`  申請の状態: ${await statusOf(cluster, url)}`)
    if (saga === 'orchestration') {
      const rows = query(cluster, 'expense', 'SELECT * FROM expense_sagas')
      for (const row of rows) {
        console.log(
          `  expense_sagas: ${short(String(row.report_id))} ${String(row.state)}`,
        )
      }
    }
  })
}

console.log(
  `\n起動したプロセス ${started} 個、残っているプロセス ${remaining} 個`,
)
