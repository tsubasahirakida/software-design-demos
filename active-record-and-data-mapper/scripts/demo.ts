import type { DatabaseSync } from 'node:sqlite'
import { ExpenseReport as ActiveReport } from '../active-record/expense-report.js'
import {
  ExpenseReport,
  type Actor,
  type ExpenseItem,
} from '../data-mapper/expense-report.js'
import { ReportMapper } from '../data-mapper/report-mapper.js'
import { createReportRepository } from '../data-mapper/report-repository.js'
import { openDatabase } from '../shared/database.js'

const applicant: Actor = { userId: 'sato', role: 'applicant' }
const manager: Actor = { userId: 'suzuki', role: 'manager' }
const item: ExpenseItem = {
  date: '2026-12-01',
  category: 'transport',
  amount: 1200,
  memo: '客先への往復',
}

function showRows(db: DatabaseSync): string {
  const reports = db
    .prepare(
      'SELECT id, applicant_id, status, rejection_reason FROM reports ORDER BY id',
    )
    .all()
  const items = db
    .prepare(
      'SELECT report_id, seq, date, category, amount, memo FROM items ORDER BY report_id, seq',
    )
    .all()
  return JSON.stringify({ reports, items })
}

const activeDb = openDatabase()
const mapperDb = openDatabase()
try {
  const active = ActiveReport.create(activeDb, '1', applicant.userId)
  active.addItem(applicant, item)
  active.submit(applicant)
  active.approve(manager)
  active.save()

  const mapper = new ReportMapper(mapperDb)
  const reports = createReportRepository(mapper)
  const mapped = ExpenseReport.create('1', applicant.userId)
  const results = [
    mapped.addItem(applicant, item),
    mapped.submit(applicant),
    mapped.approve(manager),
  ]
  if (results.some((result) => !result.ok))
    throw new Error('デモの初期操作が失敗しました')
  reports.save(mapped)

  console.log('Active Record:', showRows(activeDb))
  console.log('Data Mapper:  ', showRows(mapperDb))
  if (showRows(activeDb) !== showRows(mapperDb))
    throw new Error('保存結果が一致しません')
  console.log(
    '読み戻した状態:',
    ActiveReport.find(activeDb, '1')?.status,
    reports.findById('1')?.status,
  )

  for (const db of [activeDb, mapperDb]) {
    db.prepare(
      "UPDATE reports SET status = 'rejected', rejection_reason = NULL WHERE id = ?",
    ).run('1')
  }
  console.log(
    '不整合のある行を復元 (Active Record):',
    ActiveReport.find(activeDb, '1')?.rejectionReason,
  )
  try {
    reports.findById('1')
  } catch (error) {
    if (!(error instanceof Error)) throw error
    console.log('不整合のある行を復元 (Data Mapper):', error.message)
  }
} finally {
  mapperDb.close()
  activeDb.close()
}
