import { describe, expect, it } from 'vitest'
import { createReportService } from '../src/application/report-service.js'
import { ExpenseReport } from '../src/domain/model/expense-report.js'
import { createMemoryReports } from '../src/infrastructure/memory-reports.js'

describe('アプリケーションサービス', () => {
  it('保存したあとに通知し、HTTP用の形に依存しない結果を返す', async () => {
    const reports = createMemoryReports()
    const applicant = { userId: 'sato', role: 'applicant' } as const
    const report = ExpenseReport.create(
      await reports.nextId(),
      applicant.userId,
    )
    report.addItem(applicant, {
      date: '2026-12-01',
      category: 'transport',
      amount: 1200,
      memo: '往復',
    })
    report.submit(applicant)
    await reports.save(report)

    const observed: Array<Promise<ExpenseReport | undefined>> = []
    const service = createReportService(reports, {
      send: () => observed.push(reports.findById(report.id)),
    })
    expect(
      await service.approve(report.id, { userId: 'suzuki', role: 'manager' }),
    ).toEqual({
      ok: true,
      value: { status: 'approved' },
    })
    expect((await Promise.all(observed)).map((saved) => saved?.status)).toEqual(
      ['approved'],
    )
  })

  it('申請がなければ通知せず、エラーを返す', async () => {
    const service = createReportService(createMemoryReports(), {
      send: () => {
        throw new Error('通知された')
      },
    })
    expect(
      await service.approve('missing', { userId: 'suzuki', role: 'manager' }),
    ).toEqual({
      ok: false,
      error: 'not_found',
    })
  })
})
