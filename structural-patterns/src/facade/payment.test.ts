import { describe, expect, it } from 'vitest'
import { err, ok } from '../result.js'
import {
  createAccountDirectory,
  createPaymentLedger,
  createTransferScheduler,
} from './parts.js'
import { createPaymentService, type ApprovedReport } from './payment.js'

const report: ApprovedReport = {
  id: '1',
  applicantId: 'sato',
  status: 'approved',
  total: 12_000,
}

function setup() {
  const lines: string[] = []
  const log = (line: string) => void lines.push(line)
  const service = createPaymentService(
    createAccountDirectory({ sato: { bank: 'みどり銀行', number: '1234567' } }),
    createTransferScheduler(log),
    createPaymentLedger(log),
  )
  return { service, lines }
}

describe('requestPayment', () => {
  it('予約して記録する', () => {
    const { service, lines } = setup()
    expect(service.requestPayment(report)).toEqual(ok('T1'))
    expect(lines).toHaveLength(2)
  })

  it('承認前や口座がない場合は、何もしない', () => {
    const { service, lines } = setup()
    expect(service.requestPayment({ ...report, status: 'submitted' })).toEqual(
      err('not_approved'),
    )
    expect(
      service.requestPayment({ ...report, applicantId: 'tanaka' }),
    ).toEqual(err('no_account'))
    expect(lines).toEqual([])
  })
})
