// ID は実行時にはただの文字列。型の上でだけ区別する
export type ReportId = string & { readonly __brand: 'ReportId' }
export type EmployeeId = string & { readonly __brand: 'EmployeeId' }

// 文字列から ID を作る場所。as を書くのはここだけにする
export const reportId = (value: string) => value as ReportId
export const employeeId = (value: string) => value as EmployeeId
