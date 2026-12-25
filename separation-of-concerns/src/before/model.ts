export type Manager = { id: string; email: string }

export type Department = { name: string; manager: Manager }

export type Employee = { id: string; department: Department }

export type ExpenseReport = { id: string; applicant: Employee }
