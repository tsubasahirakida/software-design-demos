import type { Employee } from './employee.js'

export { hire, type Employee, type NewEmployee } from './employee.js'

export type Organization = {
  findEmployee(id: string): Employee | undefined
}

export function createOrganization(employees: Employee[]): Organization {
  const byId = new Map(employees.map((e) => [e.id, e]))
  return { findEmployee: (id) => byId.get(id) }
}
