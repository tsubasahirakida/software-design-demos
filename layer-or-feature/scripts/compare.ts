import { deepStrictEqual, equal, match, notEqual } from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import {
  cpSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import type { Hono } from 'hono'
import {
  accounting,
  applicant,
  approvalTrace,
  manager,
  post,
} from './scenario.js'

const root = join(import.meta.dirname, '..')
const variants = ['by-layer', 'by-feature'] as const
type Variant = (typeof variants)[number]
type BuildApp = () => Hono

function prepare(directory: string) {
  for (const variant of variants)
    cpSync(join(root, variant), join(directory, variant), { recursive: true })
  for (const name of [
    'package.json',
    'tsconfig.json',
    '.dependency-cruiser.cjs',
  ]) {
    cpSync(join(root, name), join(directory, name))
  }
  symlinkSync(
    join(root, 'node_modules'),
    join(directory, 'node_modules'),
    'junction',
  )
}

async function open(directory: string, variant: Variant) {
  const url = pathToFileURL(join(directory, variant, 'main.ts'))
  return ((await import(url.href)) as { buildApp: BuildApp }).buildApp()
}

function verifyTypes(directory: string) {
  return spawnSync(
    process.execPath,
    [
      join(root, 'node_modules/typescript/bin/tsc'),
      '--project',
      join(directory, 'tsconfig.json'),
    ],
    { cwd: directory, encoding: 'utf8' },
  )
}

async function verifyComments(directory: string) {
  for (const variant of variants) {
    const app = await open(directory, variant)
    await app.request('/reports', post(applicant))
    const added = await app.request(
      '/reports/1/comments',
      post(applicant, { text: '領収書を確認' }),
    )
    const another = await app.request(
      '/reports/1/comments',
      post(applicant, { text: '内容を追記' }),
    )
    const invalid = await app.request(
      '/reports/1/comments',
      post(applicant, { text: '  ' }),
    )
    const forbidden = await app.request(
      '/reports/1/comments',
      post(manager, { text: '内容を追記' }),
    )
    const missing = await app.request(
      '/reports/2/comments',
      post(applicant, { text: '存在しない' }),
    )
    deepStrictEqual(
      [
        added.status,
        another.status,
        invalid.status,
        forbidden.status,
        missing.status,
      ],
      [201, 201, 400, 403, 404],
    )
    equal(await added.text(), '{"count":1}')
    equal(await another.text(), '{"count":2}')
  }
  console.log('どちらも POST /reports/1/comments で 201 {"count":2} まで確認')
}

async function verifyRequestId(directory: string) {
  for (const variant of variants) {
    const app = await open(directory, variant)
    const ok = await app.request('/reports')
    const missing = await app.request('/missing')
    equal(ok.status, 200)
    equal(missing.status, 404)
    const first = ok.headers.get('x-request-id') ?? ''
    const second = missing.headers.get('x-request-id') ?? ''
    match(first, /^[\da-f-]+$/)
    match(second, /^[\da-f-]+$/)
    notEqual(first, second)
  }
  console.log('どちらも 200 と 404 の応答に別々の x-request-id を確認')
}

async function verifyAccounting(directory: string) {
  const layerApp = await open(directory, 'by-layer')
  const featureApp = await open(directory, 'by-feature')
  const trace = await approvalTrace(
    (path, init) => layerApp.request(path, init),
    120_000,
  )
  const featureTrace = await approvalTrace(
    (path, init) => featureApp.request(path, init),
    120_000,
  )
  deepStrictEqual(trace, featureTrace)
  equal(trace[4]?.body, '{"status":"awaiting_accounting"}')
  equal(
    trace[5]?.body,
    '[{"id":"1","applicantId":"sato","status":"経理の承認待ち","total":120000}]',
  )
  equal(trace[6]?.body, '{"status":"approved"}')
  for (const { path, status, body } of trace.slice(4, 7)) {
    console.log(`${path} -> ${status} ${body}`)
  }
  for (const variant of variants) {
    const app = await open(directory, variant)
    await app.request('/reports', post(applicant))
    await app.request(
      '/reports/1/items',
      post(applicant, {
        date: '2026-12-01',
        category: 'lodging',
        amount: 100_000,
        memo: '',
      }),
    )
    await app.request('/reports/1/submit', post(applicant))
    await app.request('/reports/1/approve', post(manager))
    equal(
      (
        await app.request(
          '/reports/1/reject',
          post(manager, { reason: '明細' }),
        )
      ).status,
      403,
    )
    const rejected = await app.request(
      '/reports/1/reject',
      post(accounting, { reason: '明細' }),
    )
    equal(rejected.status, 200)
    equal(await rejected.text(), '{"status":"rejected"}')
  }

  const files = [
    'by-layer/domain/model/expense-report.ts',
    'by-feature/reports/domain/model/expense-report.ts',
  ]
  for (const file of files) {
    const path = join(directory, file)
    const original = readFileSync(path, 'utf8')
    const unfinished = original.replace(
      "    case 'awaiting_accounting':\n      return 'accounting'\n",
      '',
    )
    notEqual(original, unfinished)
    writeFileSync(path, unfinished)
  }
  const broken = verifyTypes(directory)
  equal(broken.status, 2)
  match(broken.stdout, /awaiting_accounting.*not assignable to type 'never'/)
  console.log(
    'どちらも経理承認・経理の差し戻しを確認。承認担当の case を消すと TS2322',
  )
}

function verifyViolation(directory: string) {
  const result = spawnSync(
    process.execPath,
    [
      join(root, 'node_modules/dependency-cruiser/bin/dependency-cruiser.mjs'),
      '--config',
      '.dependency-cruiser.cjs',
      'by-feature',
    ],
    { cwd: directory, encoding: 'utf8' },
  )
  equal(result.status, 1, result.error?.message ?? result.stderr)
  const output = result.stdout + result.stderr
  match(output, /error use-public-entry/)
  console.log(output.trim())
}

for (const variant of variants) {
  const files = readdirSync(join(root, variant), {
    recursive: true,
    encoding: 'utf8',
  }).filter((file) => file.endsWith('.ts'))
  const lines = files.reduce((total, file) => {
    const source = readFileSync(join(root, variant, file), 'utf8')
    return total + source.trimEnd().split('\n').length
  }, 0)
  console.log(
    `${variant} の実装: ${files.length} ファイル、${lines} 行（空行込み）`,
  )
}

const checks = [
  ['comments', verifyComments],
  ['request-id', verifyRequestId],
  ['accounting-approval', verifyAccounting],
  ['violation', verifyViolation],
] as const
for (const [name, verify] of checks) {
  console.log(`\n== ${name} ==`)
  const directory = mkdtempSync(join(tmpdir(), 'layer-or-feature-'))
  try {
    prepare(directory)
    const patch = join(root, 'changes', `${name}.patch`)
    const stats = execFileSync('git', ['apply', '--numstat', patch], {
      cwd: directory,
      encoding: 'utf8',
    })
    for (const variant of variants) {
      const files = stats
        .trim()
        .split('\n')
        .map((line) => line.split('\t').at(-1) ?? '')
        .filter((file) => file.startsWith(`${variant}/`))
      const sections = new Set(
        files.map((file) => file.split('/').slice(1, -1)[0] ?? '(直下)'),
      )
      console.log(
        `${variant}: ${files.length} ファイル、区分 ${sections.size}（${[...sections].join(', ')}）`,
      )
    }
    execFileSync('git', ['apply', patch], { cwd: directory })
    const types = verifyTypes(directory)
    equal(types.status, 0, types.error?.message ?? types.stdout)
    await verify(directory)
  } finally {
    rmSync(directory, { recursive: true, force: true })
  }
}
