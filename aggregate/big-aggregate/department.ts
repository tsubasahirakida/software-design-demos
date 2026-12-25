// 悪い例: 部署を集約にして、所属する全員の申請を中に持つ
import {
  ExpenseReport,
  type Actor,
  type ReportSnapshot,
} from '../src/domain/model/expense-report.js'
import type { ReportId } from '../src/domain/model/ids.js'
import { err, ok, type Result } from '../src/domain/model/result.js'

export type DepartmentSnapshot = {
  id: string
  reports: ReportSnapshot[]
  version: number
}

export class Department {
  readonly #id: string
  readonly #reports: ExpenseReport[]
  readonly #version: number

  private constructor(snapshot: DepartmentSnapshot) {
    this.#id = snapshot.id
    this.#reports = snapshot.reports.map((r) => ExpenseReport.reconstruct(r))
    this.#version = snapshot.version
  }

  static reconstruct(snapshot: DepartmentSnapshot): Department {
    return new Department(snapshot)
  }

  get loadedReports(): number {
    return this.#reports.length
  }

  submit(id: ReportId, actor: Actor): boolean {
    const report = this.#reports.find((r) => r.id === id)
    return report?.submit(actor).ok ?? false
  }

  snapshot(): DepartmentSnapshot {
    return {
      id: this.#id,
      reports: this.#reports.map((r) => r.snapshot()),
      version: this.#version,
    }
  }
}

export function createDepartments(initial: DepartmentSnapshot) {
  let stored = structuredClone(initial)

  return {
    find: () => Department.reconstruct(stored),
    save(department: Department): Result<void, 'conflict'> {
      const snapshot = department.snapshot()
      if (snapshot.version !== stored.version) return err('conflict')
      stored = { ...snapshot, version: stored.version + 1 }
      return ok(undefined)
    },
  }
}
