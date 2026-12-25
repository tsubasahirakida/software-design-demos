export type Manager = { id: string; email: string }

export class Department {
  readonly #manager: Manager

  constructor(manager: Manager) {
    this.#manager = manager
  }

  approverContact(): string {
    return this.#manager.email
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
