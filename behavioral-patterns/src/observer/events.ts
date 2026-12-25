// Observer：出来事を、受け取りたい側に知らせる
export type ReportApproved = {
  reportId: string
  applicantId: string
  total: number
}

export type Listener = (event: ReportApproved) => void

export function createApprovedEvents() {
  const listeners: Listener[] = []
  return {
    subscribe: (listener: Listener): void => {
      listeners.push(listener)
    },
    // 登録した順に、同期で呼ぶ
    publish: (event: ReportApproved): void => {
      for (const listener of listeners) listener(event)
    },
  }
}
