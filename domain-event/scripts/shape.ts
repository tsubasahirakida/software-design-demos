import { readFileSync } from 'node:fs'
import ts from 'typescript'

// アプリケーションサービスの関数ごとに、行数と if の数を数える
export function shapeOf(path: URL) {
  const text = readFileSync(path, 'utf8')
  const source = ts.createSourceFile(
    path.pathname,
    text,
    ts.ScriptTarget.Latest,
  )
  const factory = source.statements.find(
    (node): node is ts.FunctionDeclaration =>
      ts.isFunctionDeclaration(node) &&
      node.name?.text === 'createReportService',
  )
  const lineOf = (pos: number) => source.getLineAndCharacterOfPosition(pos).line

  return (factory?.body?.statements ?? []).flatMap((node) => {
    if (!ts.isFunctionDeclaration(node) || !node.name) return []
    let ifs = 0
    const walk = (child: ts.Node) => {
      if (ts.isIfStatement(child) || ts.isConditionalExpression(child)) ifs++
      ts.forEachChild(child, walk)
    }
    walk(node)
    const lines = lineOf(node.end) - lineOf(node.getStart(source)) + 1
    return [{ name: node.name.text, lines, ifs }]
  })
}
