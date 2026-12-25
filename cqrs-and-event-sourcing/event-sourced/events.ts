// イベントソーシングでは、この出来事の列が申請の正のデータになる
export type ReportEvent =
  | { type: 'ReportCreated'; at: string; applicantId: string }
  | {
      type: 'ItemAdded'
      at: string
      category: string
      amount: number
      // あとから足した項目
      taxRate: number
    }
  | { type: 'ReportSubmitted'; at: string }
  | { type: 'ReportApproved'; at: string; approverId: string }
