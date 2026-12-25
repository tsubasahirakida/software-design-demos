import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import ts from 'typescript'
import { fitsMonthlyLimit } from './monthly-limit.js'

const chapter = resolve(import.meta.dirname, '../../onion-refactoring/src')

function sources(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const file = join(directory, entry.name)
    if (entry.isDirectory()) return sources(file)
    return entry.name.endsWith('.ts') ? [file] : []
  })
}

function layer(file: string) {
  const parts = relative(chapter, file).split('/')
  return parts[0] === 'domain' ? parts.slice(0, 2).join('/') : parts[0]
}

const edges = new Map<string, number>()
for (const file of sources(chapter)) {
  const source = ts.createSourceFile(
    file,
    readFileSync(file, 'utf8'),
    ts.ScriptTarget.Latest,
  )
  for (const statement of source.statements) {
    if (!ts.isImportDeclaration(statement)) continue
    if (!ts.isStringLiteral(statement.moduleSpecifier)) continue
    const specifier = statement.moduleSpecifier.text
    const from = layer(file)
    const to = specifier.startsWith('.')
      ? layer(resolve(dirname(file), specifier))
      : specifier
    const edge = `${from} → ${to}`
    edges.set(edge, (edges.get(edge) ?? 0) + 1)
  }
}

console.log('第24章の import 宣言（型だけの import を含む）')
for (const [edge, count] of [...edges].sort()) console.log(`${edge}: ${count}`)
console.log('\n仮の月間上限 50万円に対して、既存40万円・追加12万円:')
console.log(
  fitsMonthlyLimit(
    'sato',
    '2026-12',
    [{ month: '2026-12', applicantId: 'sato', total: 400_000 }],
    120_000,
  ),
)
