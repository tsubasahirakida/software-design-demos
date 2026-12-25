// 悪い例: 申請がほかの集約をオブジェクトで持ち、保存がそこまで及ぶ
import { createEmployees, type Employee } from './organization.js'

type Report = { id: string; applicant: Employee; memo: string }

export function memoChangedByReference() {
  const employees = createEmployees()
  const report: Report = {
    id: '1',
    applicant: employees.find('sato'), // 佐藤さんの情報ごと読み込む
    memo: '',
  }

  // その間に、組織の側で上長が変わる
  employees.save({ ...employees.find('sato'), manager: 'tanaka' })

  // 申請のメモを直して保存すると、たどれる社員も書き戻される
  report.memo = '領収書を添付しました'
  const save = (r: Report) => employees.save(r.applicant)
  save(report)

  return employees.find('sato').manager
}
