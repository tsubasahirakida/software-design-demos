import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const pathOf = (path: string) => fileURLToPath(new URL(path, import.meta.url))

// ファイルが import している相手を並べる
function printImports(file: string): void {
  const source = readFileSync(pathOf(file), 'utf8')
  const targets = [...source.matchAll(/from '([^']+)'/g)].map((m) => m[1])
  console.log(`${file.slice(2)}`)
  for (const target of targets) console.log(`  -> ${target}`)
}

// 2つのファイルの違いを行数で出す
function printDiff(before: string, after: string): void {
  const result = spawnSync(
    'git',
    [
      'diff',
      '--no-index',
      '--no-ext-diff',
      '--numstat',
      pathOf(before),
      pathOf(after),
    ],
    { encoding: 'utf8' },
  )
  // 違いがなければ 0、違いがあれば 1
  if (result.status !== 0 && result.status !== 1) {
    throw new Error(result.stderr)
  }
  const [plus = '0', minus = '0'] = result.stdout.split('\t')
  console.log(`  ${before.slice(2)}: +${plus || 0} -${minus}`)
}

console.log('== 承認のコードが import しているもの ==')
printImports('./before/approve.ts')
printImports('./interface-on-wrong-side/approve.ts')
printImports('./after/approval/approve.ts')

console.log('\n== 保存の実装が import しているもの（after） ==')
printImports('./after/infrastructure/sqlite-report-repository.ts')

console.log('\n== 保存先を SQLite から Map に変える：直したファイル ==')
console.log('before')
printDiff('./before/approve.ts', './before-with-map/approve.ts')
console.log('interface-on-wrong-side')
printDiff(
  './interface-on-wrong-side/approve.ts',
  './interface-on-wrong-side-with-map/approve.ts',
)
printDiff(
  './interface-on-wrong-side/storage/report-storage.ts',
  './interface-on-wrong-side-with-map/storage/report-storage.ts',
)
console.log('after')
// 2つの組み立てが、同じ承認のファイルを import していることを表示する
for (const file of ['./after/main.ts', './after/main-with-map.ts']) {
  const source = readFileSync(pathOf(file), 'utf8')
  const target = source.match(/from '([^']*\/approve\.js)'/)?.[1]
  console.log(`  ${file.slice(2)} が import する承認: ${target}`)
}
printDiff('./after/main.ts', './after/main-with-map.ts')

console.log('\n== after を組み立てて動かす（SQLite） ==')
await import('./after/main.js')
console.log('\n== 組み立てだけを変えて動かす（Map） ==')
await import('./after/main-with-map.js')

// 実行時間は beforeEach を含み、モジュールの読み込みは含まない
console.log('\n== テストの準備の行数と、テストの実行時間 ==')
const root = pathOf('..')
for (const file of ['before.test.ts', 'after.test.ts']) {
  const source = readFileSync(pathOf(`./${file}`), 'utf8')
  const setup = source
    .split('// 準備:ここから\n')[1]
    ?.split('// 準備:ここまで')[0]
  const lines = setup
    ?.split('\n')
    .filter((line) => line.trim() !== '' && !line.trim().startsWith('//'))

  const output = join(mkdtempSync(join(tmpdir(), 'vitest-')), 'report.json')
  spawnSync(
    'node_modules/.bin/vitest',
    ['run', `src/${file}`, '--reporter=json', `--outputFile=${output}`],
    { cwd: root, encoding: 'utf8' },
  )
  const report = JSON.parse(readFileSync(output, 'utf8')) as {
    testResults: { startTime: number; endTime: number }[]
  }
  rmSync(dirname(output), { recursive: true })
  const [result] = report.testResults
  if (!result) throw new Error('テストの結果がありません')
  const time = (result.endTime - result.startTime).toFixed(1)
  console.log(`${file}: 準備 ${lines?.length} 行、実行 ${time} ms`)
}
