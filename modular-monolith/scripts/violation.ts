// わざと境界を越えるコードを足して、何が止めるかを見る。
// src をコピーした作業用のフォルダに足すので、元のコードは変わらない
import { execFileSync } from 'node:child_process'
import {
  cpSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { join } from 'node:path'
import { foreignTables } from '../checks/table-owners.js'

const root = join(import.meta.dirname, '..')
const bin = (name: string) => join(root, 'node_modules/.bin', name)
const work = mkdtempSync(join(root, '.violation-'))

function run(name: string, args: string[]): string {
  try {
    return execFileSync(bin(name), args, { cwd: work, encoding: 'utf8' })
  } catch (error) {
    // 違反があると終了コードが 0 でなくなる。出力は stdout に出る
    return String((error as { stdout: string }).stdout)
  }
}

function edit(file: string, change: (source: string) => string) {
  const path = join(work, file)
  writeFileSync(path, change(readFileSync(path, 'utf8')))
}

try {
  for (const file of ['src', 'tsconfig.json', '.dependency-cruiser.cjs']) {
    cpSync(join(root, file), join(work, file), { recursive: true })
  }

  // 1. 支払いが、経費申請の集約を直接読む
  edit(
    'src/modules/payment/payments.ts',
    (s) =>
      `import { ExpenseReport } from '../expense/domain/model/expense-report.js'\n${s}\nexport const peek = ExpenseReport\n`,
  )
  // 2. 経費申請が、支払いの型を知る
  edit(
    'src/modules/expense/application/report-service.ts',
    (s) =>
      `import type { PaymentCompleted } from '../../payment/index.js'\n${s}\nexport type Peek = PaymentCompleted\n`,
  )
  // 3. 経費申請の SQL が、組織のテーブルを JOIN する
  edit('src/modules/expense/infrastructure/sqlite-queries.ts', (s) =>
    s.replace(
      "  WHERE r.status IN ('submitted'",
      "  JOIN organization_employees e ON e.id = r.applicant_id\n  WHERE r.status IN ('submitted'",
    ),
  )

  console.log('== 型検査 ==')
  console.log(run('tsc', ['-p', 'tsconfig.json']) || 'エラーなし')
  console.log('== dependency-cruiser ==')
  console.log(run('depcruise', ['--config', '.dependency-cruiser.cjs', 'src']))
  console.log('== テーブルの持ち主の検査 ==')
  console.log(foreignTables(join(work, 'src/modules')).join('\n'))
} finally {
  rmSync(work, { recursive: true, force: true })
}
