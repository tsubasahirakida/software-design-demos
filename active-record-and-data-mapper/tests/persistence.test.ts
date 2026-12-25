import { expect, it } from 'vitest'
import { ExpenseReport as ActiveReport } from '../active-record/expense-report.js'
import {
  ExpenseReport,
  type Actor,
  type ExpenseItem,
} from '../data-mapper/expense-report.js'
import { ReportMapper } from '../data-mapper/report-mapper.js'
import { openDatabase } from '../shared/database.js'

const applicant: Actor = { userId: 'sato', role: 'applicant' }
const manager: Actor = { userId: 'suzuki', role: 'manager' }
const item: ExpenseItem = {
  date: '2026-12-01',
  category: 'transport',
  amount: 1200,
  memo: '',
}

it('Active Record：明細がない申請は提出できない', () => {
  const db = openDatabase()
  try {
    const report = ActiveReport.create(db, '1', applicant.userId)
    expect(() => report.submit(applicant)).toThrow(
      '明細がない申請は提出できません',
    )
  } finally {
    db.close()
  }
})

it('Data Mapper 版のドメインモデル：明細がない申請は提出できない', () => {
  const report = ExpenseReport.create('1', applicant.userId)
  expect(report.submit(applicant)).toEqual({ ok: false, error: 'no_items' })
})

it('Data Mapper：差し戻し理由と明細をまとめて往復できる', () => {
  const db = openDatabase()
  try {
    const mapper = new ReportMapper(db)
    const report = ExpenseReport.create('1', applicant.userId)
    expect(report.addItem(applicant, item).ok).toBe(true)
    expect(report.submit(applicant).ok).toBe(true)
    expect(report.reject(manager, '領収書なし').ok).toBe(true)
    mapper.save(report)
    expect(mapper.findById('1')?.snapshot()).toEqual(report.snapshot())
  } finally {
    db.close()
  }
})

it('Data Mapper：理由が NULL の差し戻しを復元しない', () => {
  const db = openDatabase()
  try {
    const mapper = new ReportMapper(db)
    db.exec("INSERT INTO reports VALUES ('1', 'sato', 'rejected', NULL)")
    expect(() => mapper.findById('1')).toThrow(
      '申請 1 の差し戻し理由がありません',
    )
  } finally {
    db.close()
  }
})
