// 経費申請と支払いが、1つの DB ファイルを共有する
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { createExpenseStore as createV1 } from './expense-v1.js'
import { createExpenseStore as createV2 } from './expense-v2.js'
import { payableReports } from './payment.js'

export function runSharedDatabase() {
  const dir = mkdtempSync(join(tmpdir(), 'shared-db-'))
  try {
    const file = join(dir, 'app.db')
    // それぞれのサービスが、同じファイルを開く
    using expenseDb = new DatabaseSync(file)
    using paymentDb = new DatabaseSync(file)

    const tryPayment = () => {
      try {
        const rows = payableReports(paymentDb)
        console.log(`  支払いが読めた件数: ${rows.length}`)
      } catch (error) {
        console.log(`  支払いが失敗: ${(error as Error).message}`)
      }
    }

    const v1 = createV1(expenseDb)
    v1.saveApproved({ id: 'r1', applicantId: 'sato', amountYen: 1200 })
    console.log('経費申請 v1')
    tryPayment()

    const v2 = createV2(expenseDb)
    v2.saveApproved({ id: 'r2', applicantId: 'tanaka', amountYen: 800 })
    console.log('経費申請 v2（列名を変えてデプロイ）')
    console.log(`  経費申請は読める: ${v2.find('r2')?.applicantId}`)
    tryPayment()
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}
