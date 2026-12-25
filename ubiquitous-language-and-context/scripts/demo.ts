import { equal } from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import {
  cpSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join, relative } from 'node:path'

const root = join(import.meta.dirname, '..')
const versions = ['shared-model', 'bounded'] as const
type Version = (typeof versions)[number]

type TestReport = {
  testResults: {
    name: string
    assertionResults: {
      ancestorTitles: string[]
      title: string
      status: string
    }[]
  }[]
}

function test(directory: string, folders: string[]) {
  const output = mkdtempSync(join(tmpdir(), 'vitest-report-'))
  const file = join(output, 'report.json')
  spawnSync(
    process.execPath,
    [
      join(root, 'node_modules/vitest/vitest.mjs'),
      'run',
      '--reporter=json',
      `--outputFile=${file}`,
      ...folders,
    ],
    { cwd: directory, encoding: 'utf8' },
  )
  const report = JSON.parse(readFileSync(file, 'utf8')) as TestReport
  rmSync(output, { recursive: true })
  return report.testResults
    .flatMap((file) =>
      file.assertionResults.map((t) => ({
        file: relative(directory, file.name),
        name: `${t.ancestorTitles.join(' ')} > ${t.title}`,
        passed: t.status === 'passed',
      })),
    )
    .sort((a, b) => a.file.localeCompare(b.file))
}

// 型エラーが出たファイルの一覧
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
  const directory = realpathSync(mkdtempSync(join(tmpdir(), 'context-')))
  for (const name of [
    version,
    'shared',
    'package.json',
    'tsconfig.json',
    'vitest.config.ts',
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

function report(directory: string, version: Version) {
  const errors = typeErrorFiles(directory)
  const results = test(directory, [version])
  const failed = results.filter((t) => !t.passed)
  console.log(`  型エラーのあるファイル: ${errors.length}`)
  for (const file of errors) console.log(`    ${file}`)
  console.log(`  落ちたテスト: ${failed.length} / ${results.length}`)
  for (const t of failed) console.log(`    ${t.name}`)
}

console.log('== 業務の言葉で読めるテスト名（naming と bounded） ==')
for (const t of test(root, ['naming', 'bounded'])) {
  equal(t.passed, true, t.name)
  console.log(`  ${t.name}`)
}

for (const version of versions) {
  console.log(`\n== ${version}: 組織の側で兼務に対応する ==`)
  const directory = prepare(version)
  try {
    const name = version === 'shared-model' ? 'shared' : 'bounded'
    const files = apply(directory, `concurrent-post-${name}`)
    console.log(`  組織の担当が直したファイル: ${files.length}`)
    for (const file of files) console.log(`    ${file}`)
    report(directory, version)

    if (version === 'shared-model') {
      const followUp = apply(directory, 'follow-up-shared')
      console.log('  -- 経費と支払いを追いかけて直したあと --')
      console.log(`  追加で直したファイル: ${followUp.length}`)
      for (const file of followUp) console.log(`    ${file}`)
      report(directory, version)
    }
  } finally {
    rmSync(directory, { recursive: true, force: true })
  }
}
