import type { Employee } from './employee.js'

export { hire, type Employee, type NewEmployee } from './employee.js'

// 公開ホストサービス：組織が、ほかのコンテキストに向けて出す窓口
export type OrganizationService = {
  findEmployee(id: string): Employee | undefined
}

export function createOrganization(employees: Employee[]): OrganizationService {
  const byId = new Map(employees.map((e) => [e.id, e]))
  return { findEmployee: (id) => byId.get(id) }
}
