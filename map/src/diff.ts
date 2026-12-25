import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const before = fileURLToPath(new URL('./app.ts', import.meta.url))
const after = fileURLToPath(new URL('./app-with-change.ts', import.meta.url))

// 差分のまとまりが、どの部分にあるかを、直前の見出しになる行から調べる
function sectionOf(lines: string[], lineNumber: number): string {
  for (let i = lineNumber - 1; i >= 0; i--) {
    const line = lines[i] ?? ''
    const route = /app\.(get|post)\('([^']+)'/.exec(line)
    if (route) return `${route[1]?.toUpperCase()} ${route[2]}`
    const declaration = /^(?:type|const) (\w+)/.exec(line)
    if (declaration) return declaration[1] ?? ''
  }
  return '(ファイルの先頭)'
}

export function printChangedPlaces(): void {
  // 差分があると git diff --no-index は終了コード 1 を返す
  const result = spawnSync(
    'git',
    [
      'diff',
      '--no-index',
      '--no-color',
      '--no-ext-diff',
      '--unified=0',
      before,
      after,
    ],
    { encoding: 'utf8' },
  )
  if (result.status !== 1) throw new Error(result.stderr)

  const lines = readFileSync(after, 'utf8').split('\n')
  const places = new Map<string, { added: number; removed: number }>()
  let section = ''

  for (const line of result.stdout.split('\n')) {
    const hunk = /^@@ -\S+ \+(\d+)/.exec(line)
    if (hunk) {
      section = ''
      const start = Number(hunk[1])
      // 追加した定数のように、まとまりの中で宣言が始まる場合も拾う
      for (let n = start; n < start + 3 && !section; n++) {
        const own = /^const (\w+)/.exec(lines[n - 1] ?? '')
        if (own) section = own[1] ?? ''
      }
      section ||= sectionOf(lines, start)
      if (!places.has(section)) places.set(section, { added: 0, removed: 0 })
      continue
    }
    const count = places.get(section)
    if (!count) continue
    if (line.startsWith('+')) count.added++
    if (line.startsWith('-')) count.removed++
  }

  for (const [name, { added, removed }] of places) {
    console.log(`  ${name}: +${added} -${removed}`)
  }
  console.log(`直した場所: ${places.size} か所`)
}
