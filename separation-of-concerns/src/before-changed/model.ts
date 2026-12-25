export type Manager = { id: string; email: string }

// 部署に上長を複数置けるようにした。先頭が主担当
export type Department = { name: string; managers: [Manager, ...Manager[]] }

export type Employee = { id: string; department: Department }

export type ExpenseReport = { id: string; applicant: Employee }
