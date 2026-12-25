import type { Cluster, Who } from '../platform/cluster.js'
import {
  createDraft,
  createWaiting,
  paymentsOf,
  sato,
  settle,
  sleep,
  specs,
  start,
  statusOf,
  suzuki,
  takahashi,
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

// 経費申請に要求を1つ送り、応答と、かかった時間、途中の出来事を出す
async function send(
  cluster: Cluster,
  label: string,
  url: string,
  who: Who,
  service = 'expense',
) {
  const startedAt = performance.now()
  const reply = await cluster.request(service, 'POST', url, who)
  const ms = Math.round(performance.now() - startedAt)
  console.log(`  ${label} -> ${reply.status} ${short(reply.text)} (${ms}ms)`)
  for (const line of await cluster.notes('expense')) {
    console.log(`     ${short(line)}`)
  }
  return reply
}

console.log('== 1. 仲介役を通す形で、申請から支払いまで ==')
await withCluster({ BROKER_INTERVAL_MS: '500' }, async (cluster) => {
  const url = await createWaiting(cluster)
  await settle(cluster)
  await cluster.calls()
  await send(cluster, '承認', `${url}/approve`, suzuki)
  await send(cluster, '直後に支払い', `${url}/pay`, takahashi, 'payment')
  await settle(cluster)
  await send(cluster, '少し後で支払い', `${url}/pay`, takahashi, 'payment')
  await settle(cluster)
  console.log(`  申請の状態: ${await statusOf(cluster, url)}`)
  console.log('  この間の、サービスどうしの呼び出し:')
  for (const c of await cluster.calls()) {
    console.log(`    ${c.from} → ${c.to} ${c.method} ${short(c.path)}`)
  }
})

console.log('\n== 2. 打ち切り：組織の応答を3秒遅らせる ==')
for (const timeout of ['0', '500']) {
  const env = {
    ORG_TIMEOUT_MS: timeout,
    ORG_RETRIES: '0',
    ORG_BREAKER: '0',
  }
  await withCluster(env, async (cluster) => {
    const url = await createWaiting(cluster)
    await cluster.request('organization', 'POST', '/_fault', undefined, {
      delayMs: 3000,
    })
    console.log(
      timeout === '0' ? '打ち切りの指定なし' : `打ち切り ${timeout}ms`,
    )
    await send(cluster, '承認', `${url}/approve`, suzuki)
  })
}

console.log('\n== 3. リトライ：組織が最初の2回だけ 503 を返す ==')
for (const retries of ['0', '2']) {
  await withCluster({ ORG_RETRIES: retries }, async (cluster) => {
    const url = await createWaiting(cluster)
    await cluster.request('organization', 'POST', '/_fault', undefined, {
      failTimes: 2,
    })
    console.log(`リトライ ${retries}回まで`)
    await send(cluster, '承認', `${url}/approve`, suzuki)
  })
}

console.log('\n== 4. 冪等性：支払いは作れたのに、応答が返らない ==')
for (const delivery of ['http', 'broker']) {
  for (const idempotent of ['0', '1']) {
    const env = {
      DELIVERY: delivery,
      IDEMPOTENT: idempotent,
      PAYMENT_TIMEOUT_MS: '500',
    }
    await withCluster(env, async (cluster) => {
      const url = await createWaiting(cluster)
      await cluster.request('payment', 'POST', '/_fault', undefined, {
        loseResponses: 1,
      })
      const way = delivery === 'http' ? '直接呼んで再試行' : '仲介役が再配信'
      console.log(
        `${way} / 冪等にする: ${idempotent === '1' ? 'はい' : 'いいえ'}`,
      )
      await send(cluster, '承認', `${url}/approve`, suzuki)
      await settle(cluster, 5000)
      const payments = await paymentsOf(cluster, url)
      console.log(`  この申請の支払いの記録: ${payments?.length}件`)
    })
  }
}

console.log('\n== 5. サーキットブレーカー：組織が応答しないまま ==')
for (const breaker of ['0', '1']) {
  const env = {
    ORG_TIMEOUT_MS: '500',
    ORG_RETRIES: '0',
    ORG_BREAKER: breaker,
  }
  await withCluster(env, async (cluster) => {
    const urls: string[] = []
    for (let i = 0; i < 6; i++) urls.push(await createWaiting(cluster))
    await cluster.request('organization', 'POST', '/_fault', undefined, {
      delayMs: 60_000,
    })
    console.log(`ブレーカー${breaker === '1' ? 'あり' : 'なし'}`)
    for (const [i, url] of urls.entries()) {
      await send(cluster, `承認${i + 1}`, `${url}/approve`, suzuki)
    }
    if (breaker === '0') return
    console.log('組織が直ったあと、1秒以上たってから')
    await cluster.request('organization', 'POST', '/_fault', undefined, {
      delayMs: 0,
    })
    await sleep(1100)
    for (const url of urls.slice(0, 1)) {
      await send(cluster, '承認', `${url}/approve`, suzuki)
    }
  })
}

console.log('\n== 6. 組織のプロセスが落ちている（接続できない） ==')
await withCluster({}, async (cluster) => {
  const url = await createWaiting(cluster)
  await cluster.stop('organization')
  await send(cluster, '承認', `${url}/approve`, suzuki)
})

console.log('\n== 7. 支払いが止まっている間の承認 ==')
for (const delivery of ['http', 'broker']) {
  const env = { DELIVERY: delivery }
  await withCluster(env, async (cluster) => {
    const url = await createWaiting(cluster)
    await cluster.stop('payment')
    console.log(delivery === 'http' ? '支払いを直接呼ぶ' : '仲介役に預ける')
    await send(cluster, '承認', `${url}/approve`, suzuki)
    await restart(cluster, 'payment', env)
    await settle(cluster)
    const payments = await paymentsOf(cluster, url)
    console.log(`  支払いを再起動したあとの記録: ${payments?.length}件`)
  })
}

async function restart(
  cluster: Cluster,
  name: string,
  env: Record<string, string> = {},
) {
  for (const spec of specs(env).filter((s) => s.name === name)) {
    await cluster.start(spec)
  }
}

console.log('\n== 8. 1つ止める（0 は接続できない） ==')
for (const stopped of ['organization', 'payment', 'notification', 'broker']) {
  await withCluster({}, async (cluster) => {
    const draft = await createDraft(cluster)
    const waiting = await createWaiting(cluster)
    const approved = await createWaiting(cluster)
    await cluster.request('expense', 'POST', `${approved}/approve`, suzuki)
    await settle(cluster)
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

    await restart(cluster, stopped)
    await sleep(300)
    await settle(cluster)
    const requested = await paymentsOf(cluster, waiting)
    console.log(
      `  再起動後: 停止中に承認を試した申請は ${await statusOf(cluster, waiting)}、支払いの記録 ${requested?.length}件`,
    )
    if (stopped === 'notification') {
      const sent = await cluster.request(
        'notification',
        'GET',
        '/notifications',
      )
      const count = (JSON.parse(sent.text) as string[]).length
      console.log(`  再起動後に届いた通知: ${count}件`)
    }
    if (stopped === 'broker') {
      const done = await paymentsOf(cluster, approved)
      console.log(
        `  停止中に支払った申請は ${await statusOf(cluster, approved)}、支払いの側は ${done?.[0]?.status}`,
      )
    }
  })
}

console.log(
  `\n起動したプロセス ${started} 個、残っているプロセス ${remaining} 個`,
)
