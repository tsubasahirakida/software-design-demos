import { equal } from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import {
  cpSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { run } from '../with-acl/main.js'

const root = join(import.meta.dirname, '..')
const versions = ['without-acl', 'with-acl'] as const
type Version = (typeof versions)[number]

type TestReport = {
  testResults: {
    assertionResults: {
      ancestorTitles: string[]
      title: string
      status: string
    }[]
  }[]
}

function test(directory: string, folder: string) {
  const file = join(directory, 'report.json')
  spawnSync(
    process.execPath,
    [
      join(root, 'node_modules/vitest/vitest.mjs'),
      'run',
      '--reporter=json',
      `--outputFile=${file}`,
      folder,
    ],
    { cwd: directory, encoding: 'utf8' },
  )
  const report = JSON.parse(readFileSync(file, 'utf8')) as TestReport
  return report.testResults.flatMap((t) => t.assertionResults)
}

function typeErrorFiles(directory: string) {
  const result = spawnSync(
    process.execPath,
    [join(root, 'node_modules/typescript/bin/tsc'), '--pretty', 'false'],
    { cwd: directory, encoding: 'utf8' },
  )
  const files = result.stdout
    .split('\n')
    .map((line) => /^(.+?)\(\d+,\d+\): error/.exec(line)?.[1])
    .filter((file) => file !== undefined)
  return [...new Set(files)].sort()
}

function apply(directory: string, name: string) {
  const patch = join(root, 'changes', `${name}.patch`)
  const files = execFileSync('git', ['apply', '--numstat', patch], {
    cwd: directory,
    encoding: 'utf8',
  })
    .trim()
    .split('\n')
    .map((line) => line.split('\t').at(-1) ?? '')
  execFileSync('git', ['apply', patch], { cwd: directory })
  return files
}

function prepare(version: Version) {
  const directory = realpathSync(
    mkdtempSync(join(tmpdir(), 'context-map-demo-')),
  )
  for (const name of [
    version,
    'shared',
    'package.json',
    'tsconfig.json',
    'vitest.config.ts',
    '.dependency-cruiser.cjs',
  ]) {
    cpSync(join(root, name), join(directory, name), { recursive: true })
  }
  symlinkSync(
    join(root, 'node_modules'),
    join(directory, 'node_modules'),
    'junction',
  )
  return directory
}

// 一般の社員が「承認できる申請の一覧」を取ると、何件返るか
function listForStaff(directory: string) {
  const script = `
    import { createOrganization, hire } from './without-acl/organization/index.js'
    import { pendingFor } from './without-acl/expense/pending.js'
    const organization = createOrganization([
      hire({ id: 'sato', name: '佐藤', departmentId: 'sales', rank: 1 }),
      hire({ id: 'yamada', name: '山田', departmentId: 'sales', rank: 1 }),
    ])
    const report = { id: '1', applicantId: 'sato', status: 'submitted', total: 1200 }
    console.log(pendingFor([report], 'yamada', organization).length)
  `
  writeFileSync(join(directory, 'list-for-staff.ts'), script)
  return execFileSync(
    process.execPath,
    [join(root, 'node_modules/tsx/dist/cli.mjs'), 'list-for-staff.ts'],
    { cwd: directory, encoding: 'utf8' },
  ).trim()
}

function report(directory: string, version: Version) {
  const errors = typeErrorFiles(directory)
  const results = test(directory, version)
  const failed = results.filter((t) => t.status !== 'passed')
  console.log(`  型エラーのあるファイル: ${errors.length}`)
  for (const file of errors) console.log(`    ${file}`)
  console.log(`  落ちたテスト: ${failed.length} / ${results.length}`)
  for (const t of failed) {
    console.log(`    ${t.ancestorTitles.join(' ')} > ${t.title}`)
  }
}

console.log('== with-acl を動かす ==')
run(console.log)

for (const version of versions) {
  console.log(`\n== ${version}: 組織の側で兼務に対応する ==`)
  const directory = prepare(version)
  try {
    const before =
      version === 'without-acl' ? listForStaff(directory) : undefined
    apply(directory, `concurrent-post-${version}`)
    report(directory, version)
    if (before !== undefined) {
      // 型エラーを直さないまま動かす（tsx は型を検査しない）
      console.log('  一般の社員 yamada に返る、承認できる申請の件数')
      console.log(`    変更の前: ${before}件`)
      console.log(`    変更の後: ${listForStaff(directory)}件`)
      // 補助のファイルが、次の型検査に混ざらないようにする
      rmSync(join(directory, 'list-for-staff.ts'))
    }
    const files = apply(directory, `follow-up-${version}`)
    console.log('  -- 経費申請の側を直したあと --')
    console.log(`  経費申請の側で直したファイル: ${files.length}`)
    for (const file of files) console.log(`    ${file}`)
    report(directory, version)
  } finally {
    rmSync(directory, { recursive: true, force: true })
  }
}

console.log('\n== 経費申請のルールが、組織の型を直接読むと ==')
const directory = prepare('with-acl')
try {
  apply(directory, 'violation')
  equal(typeErrorFiles(directory).length, 0)
  const result = spawnSync(
    process.execPath,
    [
      join(root, 'node_modules/dependency-cruiser/bin/dependency-cruiser.mjs'),
      '--config',
      '.dependency-cruiser.cjs',
      'with-acl',
      'shared',
    ],
    { cwd: directory, encoding: 'utf8' },
  )
  equal(result.status !== 0, true, result.stderr)
  console.log('型検査は通る。dependency-cruiser の結果:')
  console.log((result.stdout + result.stderr).trim())
} finally {
  rmSync(directory, { recursive: true, force: true })
}
