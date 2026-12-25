// 組み立てる場所。どのコンテキストとどのコンテキストをつなぐかを、ここで決める
import {
  createApproverDirectory,
  createExpenseService,
  type Report,
} from './expense/index.js'
import { createBankApi } from './external/bank-api.js'
import { createNotificationService } from './notification/index.js'
import { createOrganization, hire } from './organization/index.js'
import {
  createBankAcl,
  createPaymentService,
  type Payee,
} from './payment/index.js'

export function run(log: (line: string) => void) {
  const organization = createOrganization([
    hire({ id: 'sato', name: '佐藤', departmentId: 'sales', rank: 1 }),
    hire({ id: 'suzuki', name: '鈴木', departmentId: 'sales', rank: 3 }),
    hire({ id: 'tanaka', name: '田中', departmentId: 'planning', rank: 3 }),
  ])
  const notification = createNotificationService(log)
  const payees = new Map<string, Payee>([
    [
      'sato',
      { employeeId: 'sato', account: { branch: '001', number: '1234567' } },
    ],
  ])
  const payment = createPaymentService({
    payees,
    bank: createBankAcl(createBankApi(['1234567'], log)),
    notification,
  })
  const expense = createExpenseService({
    directory: createApproverDirectory(organization),
    notification,
    publish: (event) => {
      log(`[公表された言語] ${JSON.stringify(event)}`)
      const result = payment.pay(event)
      log(`[支払いの結果] ${JSON.stringify(result)}`)
    },
  })

  const report: Report = {
    id: '1',
    applicantId: 'sato',
    status: 'submitted',
    total: 1200,
  }
  for (const actorId of ['tanaka', 'suzuki']) {
    log(`${actorId} が承認する`)
    const result = expense.approve(report, actorId)
    log(
      `  -> ${JSON.stringify(result.ok ? result.value.status : result.error)}`,
    )
  }
}
