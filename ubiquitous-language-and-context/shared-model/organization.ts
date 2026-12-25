import type { Employee } from './employee.js'

export type NewEmployee = {
  id: string
  name: string
  departmentId: string
  rank: number
}

export function hire(input: NewEmployee): Employee {
  return {
    id: input.id,
    name: input.name,
    departmentId: input.departmentId,
    rank: input.rank,
    bankAccount: `${input.id}-account`,
    email: `${input.id}@example.com`,
  }
}

export function transfer(employee: Employee, departmentId: string): Employee {
  return { ...employee, departmentId }
}
