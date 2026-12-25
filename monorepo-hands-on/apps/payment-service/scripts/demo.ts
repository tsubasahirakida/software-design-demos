import { buildPaymentService } from '../src/main.js'

const payment = buildPaymentService()

// モノリスとはつながっていない。承認の知らせは、ここで手で渡す
payment.onReportApproved({
  type: 'expense.report_approved',
  version: 1,
  eventId: '1/3/ReportApproved',
  reportId: '1',
  applicantId: 'sato',
  amountYen: 1200,
})

const response = await payment.routes.request('/reports/1/pay', {
  method: 'POST',
  headers: { 'x-user-id': 'takahashi', 'x-role': 'accounting' },
})
console.log(
  `POST /reports/1/pay -> ${response.status} ${await response.text()}`,
)
console.log(
  '支払いの記録:',
  payment.list().map((p) => `${p.payeeId} ${p.amountYen}円 ${p.status}`),
)
