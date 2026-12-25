// 悪い例：組織、経費、支払い、通知が、同じ1つの型を使う
export type Employee = {
  id: string
  name: string
  departmentId: string
  rank: number // 1: 一般 3: 課長 4: 部長
  bankAccount: string
  email: string
}
