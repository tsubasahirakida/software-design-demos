import { approve as approveTax } from './before-with-tax/approval.js'
import { listRows as listTax } from './before-with-tax/list.js'
import type { ExpenseReport } from './before-with-tax/report.js'
import { paymentAmount as oldPayment } from './before/payment.js'
import { printDiff } from './diff.js'

console.log('== before: 税率を足すときに直した場所 ==')
printDiff('before', 'before-with-tax')

console.log('\n== after: 税率を足すときに直した場所 ==')
printDiff('after', 'after-with-tax')

// before で payment.ts だけ直し忘れた状態を作る。型検査は通る
const report: ExpenseReport = {
  id: '1',
  applicantId: 'sato',
  status: 'submitted',
  items: [
    {
      date: '2026-12-01',
      category: 'lodging',
      amount: 12000,
      taxRate: 10,
      memo: '',
    },
  ],
}

console.log('\n== before で payment.ts を直し忘れた場合 ==')
console.log(`通知: ${approveTax(report, 'suzuki')}`)
console.log(`一覧: ${listTax([report]).join()}`)
console.log(`支払額: ${oldPayment(report)}`)
