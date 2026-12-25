type Status = 'submitted' | 'approved'
type Report = { applicantId: string; status: Status }

// 関数で書く。受け取った値は変えず、新しい値を返す
export function approve(report: Report, approverId: string): Report {
  if (report.status !== 'submitted') throw new Error('提出済みではありません')
  if (report.applicantId === approverId) throw new Error('本人は承認できません')
  return { ...report, status: 'approved' }
}

// クラスで書く。状態は外から書き換えられない
export class ExpenseReport {
  #status: Status = 'submitted'
  readonly applicantId: string

  constructor(applicantId: string) {
    this.applicantId = applicantId
  }

  get status(): Status {
    return this.#status
  }

  approve(approverId: string): void {
    if (this.#status !== 'submitted') throw new Error('提出済みではありません')
    if (this.applicantId === approverId) throw new Error('本人は承認できません')
    this.#status = 'approved'
  }
}
