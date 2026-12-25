export type Manager = { id: string; email: string }

// 部署に上長を複数置けるようにした。先頭が主担当
export class Department {
  readonly #managers: [Manager, ...Manager[]]

  constructor(...managers: [Manager, ...Manager[]]) {
    this.#managers = managers
  }

  approverContact(): string {
    return this.#managers[0].email
  }
}

export class Employee {
  readonly #department: Department

  constructor(department: Department) {
    this.#department = department
  }

  // 自分の部署にだけ頼む
  approverContact(): string {
    return this.#department.approverContact()
  }
}

export class ExpenseReport {
  readonly id: string
  readonly #applicant: Employee

  constructor(id: string, applicant: Employee) {
    this.id = id
    this.#applicant = applicant
  }

  // 申請者にだけ頼む
  approverContact(): string {
    return this.#applicant.approverContact()
  }
}
