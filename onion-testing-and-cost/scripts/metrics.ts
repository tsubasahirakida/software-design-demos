import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import ts from 'typescript'

function sourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name)
    if (entry.isDirectory()) return sourceFiles(path)
    return entry.name.endsWith('.ts') && !entry.name.endsWith('.test.ts')
      ? [path]
      : []
  })
}

const variants = [
  ['第1章', ['../map/src/app.ts']],
  ['第19章', sourceFiles('../three-layer/src')],
  [
    '第24章',
    sourceFiles('../onion-refactoring/src').filter(
      (name) => !name.endsWith('/sqlite-reports.ts'),
    ),
  ],
] as const

console.log('通常版を動かす .ts ファイルと物理行数（空行・コメントを含む）')
for (const [label, paths] of variants) {
  const lines = paths.reduce(
    (sum, file) =>
      sum + readFileSync(file, 'utf8').trimEnd().split('\n').length,
    0,
  )
  console.log(`${label}: ${paths.length} ファイル、${lines} 行`)
}

// 自己承認のテストが要る準備の行数（空行とコメントを除く）
// 数えるもの: テスト本体で expect より前にある文（承認の呼び出しは除く）、
// そこから参照しているファイル直下の宣言、beforeEach と afterEach
function setupLines(file: string, title: string): number {
  const source = ts.createSourceFile(
    file,
    readFileSync(file, 'utf8'),
    ts.ScriptTarget.Latest,
    true,
  )
  const declarations = new Map<string, ts.Statement>()
  const included = new Set<ts.Node>()
  for (const statement of source.statements) {
    if (ts.isFunctionDeclaration(statement) && statement.name)
      declarations.set(statement.name.text, statement)
    if (ts.isVariableStatement(statement))
      for (const { name } of statement.declarationList.declarations)
        declarations.set(name.getText(), statement)
    if (/^(beforeEach|afterEach)\(/.test(statement.getText()))
      included.add(statement)
  }

  const findTest = (node: ts.Node): ts.Block | undefined => {
    if (ts.isCallExpression(node) && node.expression.getText() === 'it') {
      const [name, run] = node.arguments
      if (
        name &&
        ts.isStringLiteral(name) &&
        name.text === title &&
        run &&
        ts.isArrowFunction(run) &&
        ts.isBlock(run.body)
      )
        return run.body
    }
    return ts.forEachChild(node, findTest)
  }
  const body = findTest(source)
  if (!body) throw new Error(`${file}: テストが見つからない`)
  for (const statement of body.statements) {
    if (statement.getText().startsWith('expect(')) break
    if (!statement.getText().includes('/approve')) included.add(statement)
  }

  const addReferences = (node: ts.Node): void => {
    if (ts.isIdentifier(node)) {
      const declaration = declarations.get(node.text)
      if (declaration && !included.has(declaration)) {
        included.add(declaration)
        addReferences(declaration)
      }
    }
    ts.forEachChild(node, addReferences)
  }
  for (const node of [...included]) addReferences(node)

  return [...included]
    .flatMap((node) => node.getText().split('\n'))
    .filter((line) => line.trim() !== '' && !line.trim().startsWith('//'))
    .length
}

console.log('\n自己承認を拒むテストの準備の行数')
for (const [label, file, title] of [
  ['第1章', '../map/src/app.test.ts', '自分の申請は承認できない'],
  [
    '第19章',
    '../three-layer/src/domain/report-service.test.ts',
    '自分の申請は承認できない',
  ],
  ['第24章', 'tests/domain.test.ts', '自分の提出済み申請は承認できない'],
] as const) {
  console.log(`${label}: ${setupLines(file, title)} 行（${file}）`)
}
