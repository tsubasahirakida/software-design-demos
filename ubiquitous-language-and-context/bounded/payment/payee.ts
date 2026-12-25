// 支払いのコンテキストで、人を表す型
export type Payee = {
  employeeId: string
  bankAccount: string
  costCenter: string // 費用を計上する部署
}
