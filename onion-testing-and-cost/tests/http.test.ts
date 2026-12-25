import { expect, it } from 'vitest'
import { createReportService } from '../src/application/report-service.js'
import { ExpenseReport } from '../src/domain/model/expense-report.js'
import { createMemoryReports } from '../src/infrastructure/memory-reports.js'
import { createApp } from '../src/presentation/app.js'
import { createListApp } from '../without-mapping/list-app.js'

it('配線したAPIにPOSTして、一覧の公開契約を確かめる', async () => {
  const app = createApp(
    createReportService(createMemoryReports(), { send: () => {} }),
  )
  const create = await app.request('/reports', {
    method: 'POST',
    headers: { 'x-user-id': 'sato' },
  })
  expect(create.status).toBe(201)
  const list = await app.request('/reports')
  expect(await list.json()).toEqual([
    { id: '1', applicantId: 'sato', status: '下書き', total: 0 },
  ])
})

it('詰め替えを省いた一覧も、申請者を applicantId で返す', async () => {
  const reports = createMemoryReports()
  await reports.save(ExpenseReport.create('1', 'sato'))
  const list = await createListApp(reports).request('/reports')
  expect(await list.json()).toMatchObject([{ id: '1', applicantId: 'sato' }])
})
