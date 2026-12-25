import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import type { Cluster, Who } from '../platform/cluster.js'
import { runSharedDatabase } from '../shared-db/run.js'
import {
  createWaiting,
  paymentsOf,
  sato,
  settle,
  sleep,
  specs,
  start,
  suzuki,
} from './setup.js'

let started = 0
let remaining = 0

async function withCluster(
  env: Record<string, string>,
  run: (cluster: Cluster) => void | Promise<void>,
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

const yamada: Who = { user: 'yamada', role: 'manager' }
const applicants = ['sato', 'tanaka', 'ito', 'kato', 'sasaki']

const restart = async (cluster: Cluster, name: string) => {
  for (const spec of specs().filter((s) => s.name === name)) {
    await cluster.start(spec)
  }
}

// 5人が1件ずつ提出して、承認待ちにする
async function fiveWaiting(cluster: Cluster) {
  for (const user of applicants) await createWaiting(cluster, { user })
  await settle(cluster)
  await cluster.calls()
}

async function pending(cluster: Cluster) {
  const reply = await cluster.request('expense', 'GET', '/reports/pending')
  if (reply.status !== 200) return { status: reply.status, names: [] }
  const rows = JSON.parse(reply.text) as { applicantName: string }[]
  return { status: reply.status, names: rows.map((r) => r.applicantName) }
}

console.log('== 1. 1つの DB を共有する ==')
runSharedDatabase()

console.log('\n== 2. サービスごとに別の DB ==')
await withCluster({}, (cluster) => {
  for (const service of ['expense', 'organization', 'payment']) {
    using db = new DatabaseSync(join(cluster.dir, `${service}.db`))
    const tables = db
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table'")
      .all()
      .map((row) => String(row.name))
    console.log(`${service}.db: ${tables.sort().join(', ')}`)
  }
  using db = new DatabaseSync(join(cluster.dir, 'expense.db'))
  try {
    db.prepare(
      `SELECT r.id, e.name FROM expense_reports r
       JOIN organization_employees e ON e.id = r.applicant_id`,
    )
  } catch (error) {
    console.log(`経費申請の DB で JOIN: ${(error as Error).message}`)
  }
})

console.log('\n== 3. 承認待ちの一覧（5件）を、API の合成で作る ==')
for (const names of ['one-by-one', 'batch']) {
  await withCluster({ ORG_DATA: 'ask', NAMES: names }, async (cluster) => {
    await fiveWaiting(cluster)
    const result = await pending(cluster)
    const calls = (await cluster.calls()).filter((c) => c.to === 'organization')
    const how = names === 'batch' ? 'まとめて聞く' : '1人ずつ聞く'
    console.log(
      `${how}: ${result.status} ${result.names.join('、')} / 組織への呼び出し ${calls.length}回`,
    )
  })
}

console.log('\n== 4. 組織を止めて、一覧と承認 ==')
for (const data of ['ask', 'copy']) {
  await withCluster({ ORG_DATA: data }, async (cluster) => {
    const url = await createWaiting(cluster)
    await settle(cluster)
    await cluster.stop('organization')
    const list = await pending(cluster)
    const approve = await cluster.request(
      'expense',
      'POST',
      `${url}/approve`,
      suzuki,
    )
    const how = data === 'ask' ? 'そのつど聞く' : '写しを読む'
    const shown = [list.status, list.names.join('、')].filter(Boolean)
    console.log(`${how}: 一覧 ${shown.join(' ')} / 承認 ${approve.status}`)
  })
}

console.log('\n== 5. 改名と異動が、写しに届くまで ==')
for (const data of ['ask', 'copy']) {
  const env = { ORG_DATA: data, BROKER_INTERVAL_MS: '1000' }
  await withCluster(env, async (cluster) => {
    const url = await createWaiting(cluster)
    await settle(cluster)
    const change = { name: '山本', supervisorId: 'yamada' }
    await cluster.request(
      'organization',
      'POST',
      '/employees/sato',
      undefined,
      change,
    )
    console.log(data === 'ask' ? 'そのつど聞く' : '写しを読む')
    console.log(
      `  直後の一覧の名前: ${(await pending(cluster)).names.join('、')}`,
    )
    const old = await cluster.request(
      'expense',
      'POST',
      `${url}/approve`,
      suzuki,
    )
    console.log(`  直後に、前の上長が承認: ${old.status} ${old.text}`)

    await settle(cluster)
    const next = await createWaiting(cluster, sato)
    console.log(
      `  届いたあとの一覧の名前: ${(await pending(cluster)).names.join('、')}`,
    )
    const late = await cluster.request(
      'expense',
      'POST',
      `${next}/approve`,
      suzuki,
    )
    console.log(`  届いたあとに、前の上長が承認: ${late.status}`)
    const boss = await cluster.request(
      'expense',
      'POST',
      `${next}/approve`,
      yamada,
    )
    console.log(`  新しい上長が承認: ${boss.status}`)
  })
}

console.log('\n== 6. 支払いの記録は、いつそろうか ==')
await withCluster({ BROKER_INTERVAL_MS: '500' }, async (cluster) => {
  const url = await createWaiting(cluster)
  await settle(cluster)
  await cluster.request('expense', 'POST', `${url}/approve`, suzuki)
  console.log(
    `承認の直後: 支払いの記録 ${(await paymentsOf(cluster, url))?.length}件`,
  )
  await settle(cluster)
  console.log(
    `届いたあと: 支払いの記録 ${(await paymentsOf(cluster, url))?.length}件`,
  )

  const next = await createWaiting(cluster)
  await settle(cluster)
  await cluster.stop('payment')
  await cluster.request('expense', 'POST', `${next}/approve`, suzuki)
  await sleep(2000)
  const queue = await cluster.request('broker', 'GET', '/_queue')
  console.log(`支払いを止めて承認し、2秒後。仲介役の未配送: ${queue.text}`)
  await restart(cluster, 'payment')
  await settle(cluster)
  console.log(
    `支払いを起動し直したあと: 支払いの記録 ${(await paymentsOf(cluster, next))?.length}件`,
  )
})

console.log(
  `\n起動したプロセス ${started} 個、残っているプロセス ${remaining} 個`,
)
