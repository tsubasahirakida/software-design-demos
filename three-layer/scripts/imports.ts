import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import ts from 'typescript'

const root = join(import.meta.dirname, '..', 'src')
const layers = ['presentation', 'domain', 'data']

for (const path of readdirSync(root, {
  recursive: true,
  encoding: 'utf8',
}).sort()) {
  if (!path.endsWith('.ts') || path.endsWith('.test.ts')) continue
  const source = ts.createSourceFile(
    path,
    readFileSync(join(root, path), 'utf8'),
    ts.ScriptTarget.Latest,
  )
  for (const statement of source.statements) {
    if (
      !ts.isImportDeclaration(statement) &&
      !ts.isExportDeclaration(statement)
    )
      continue
    const specifier = statement.moduleSpecifier
    if (
      !specifier ||
      !ts.isStringLiteral(specifier) ||
      !specifier.text.startsWith('.')
    )
      continue
    const target = relative(root, join(root, dirname(path), specifier.text))
    const fromLayer = path.split('/')[0] ?? ''
    const toLayer = target.split('/')[0] ?? ''
    if (fromLayer === toLayer) continue
    console.log(`${path} -> ${target}`)
    if (
      layers.includes(fromLayer) &&
      layers.indexOf(toLayer) !== layers.indexOf(fromLayer) + 1
    ) {
      process.exitCode = 1
    }
  }
}
