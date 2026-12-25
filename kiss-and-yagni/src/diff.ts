import { spawnSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const dirOf = (name: string) =>
  fileURLToPath(new URL(`./${name}/`, import.meta.url))

// フォルダのファイル数と、空行を除いた行数を出す
export function printSize(name: string): void {
  const files = readdirSync(dirOf(name))
  const lines = files.reduce(
    (sum, file) =>
      sum +
      readFileSync(dirOf(name) + file, 'utf8')
        .split('\n')
        .filter((line) => line.trim() !== '').length,
    0,
  )
  console.log(`${name}: ${files.length} ファイル、${lines} 行`)
}

// 2つのフォルダを比べて、増えた・変わったファイルと行数を出す
export function printDiff(before: string, after: string): void {
  const names = new Set([
    ...readdirSync(dirOf(before)),
    ...readdirSync(dirOf(after)),
  ])
  const pathOf = (dir: string, file: string) =>
    existsSync(dirOf(dir) + file) ? dirOf(dir) + file : '/dev/null'
  let files = 0
  let added = 0
  let removed = 0

  for (const file of [...names].sort()) {
    const result = spawnSync(
      'git',
      [
        'diff',
        '--no-index',
        '--no-ext-diff',
        '--numstat',
        pathOf(before, file),
        pathOf(after, file),
      ],
      { encoding: 'utf8' },
    )
    // 違いがなければ 0、違いがあれば 1
    if (result.status === 0) continue
    if (result.status !== 1) throw new Error(result.stderr)

    const [plus, minus] = result.stdout.split('\t')
    console.log(`  ${file}: +${plus} -${minus}`)
    files++
    added += Number(plus)
    removed += Number(minus)
  }
  console.log(`直したファイル: ${files}（+${added} -${removed} 行）`)
}
