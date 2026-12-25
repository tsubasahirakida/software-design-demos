import { spawnSync } from 'node:child_process'
import { readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

// 2つのフォルダの同じ名前のファイルを比べて、変わったファイルと行数を出す
export function printDiff(before: string, after: string): void {
  const dirOf = (name: string) =>
    fileURLToPath(new URL(`./${name}/`, import.meta.url))
  let files = 0
  let added = 0
  let removed = 0

  for (const file of readdirSync(dirOf(before)).sort()) {
    const result = spawnSync(
      'git',
      [
        'diff',
        '--no-index',
        '--no-ext-diff',
        '--numstat',
        dirOf(before) + file,
        dirOf(after) + file,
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
