export type Report = Readonly<{
  id: string
  applicantId: string
  status: 'submitted' | 'approved'
  total: number
  month: string
}>

// 申請に関する操作を、1つのインターフェースに全部入れている
export interface ReportStore {
  findById(id: string): Report | undefined
  save(report: Report): void
  // 経理の要望で、合計だけでなく件数も返すようにした
  monthlyTotal(month: string): { count: number; total: number }
  exportAll(): string
}
