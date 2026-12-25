import { describe, expect, it } from 'vitest'
import { csvRow as csvChanged } from './after-csv-changed/csv.js'
import { submit as submitChanged } from './after-submit-changed/approval.js'
import { submit } from './after/approval.js'
import { csvRow } from './after/csv.js'
import { ExpenseReport as Changed } from './before-csv-changed/report.js'
import { ExpenseReport as Before } from './before/report.js'
import { err } from './result.js'
import { ReportSubmitter as SmallChanged } from './too-small-changed/report-submitter.js'
import { ReportSubmitter } from './too-small/report-submitter.js'

const draft = {
  id: '1',
  applicantId: 'sato',
  status: 'draft' as const,
  items: [{ amount: 99_999 }],
}
const empty = { ...draft, items: [] }

describe('CSV の行', () => {
  it('変更前', () => {
    const row = '1,sato,99999'
    expect(new Before('1', 'sato', draft.items).toCsvRow()).toBe(row)
    expect(csvRow(draft)).toBe(row)
  })

  it('変更後は件数を足し、合計を千円単位にする', () => {
    const row = '1,sato,1,100000'
    expect(new Changed('1', 'sato', draft.items).toCsvRow()).toBe(row)
    expect(csvChanged(draft)).toBe(row)
  })
})

describe('提出', () => {
  it('明細がなければ提出できない', () => {
    const submitter = new ReportSubmitter()
    expect(new Before('1', 'sato', []).submit()).toEqual(err('no_items'))
    expect(submit(empty)).toEqual(err('no_items'))
    expect(submitter.submit(empty)).toEqual(err('no_items'))
  })

  it('目的がなければ提出できない（ルールを足したあと）', () => {
    expect(submitChanged(draft, ' ')).toEqual(err('no_purpose'))
    expect(new SmallChanged().submit(draft, ' ')).toEqual(err('no_purpose'))
  })
})
