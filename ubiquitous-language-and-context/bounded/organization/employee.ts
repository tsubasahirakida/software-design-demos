// 組織のコンテキストの「社員」。所属と役職を持つ
export type Employee = {
  id: string
  name: string
  departmentId: string
  rank: number // 1: 一般 3: 課長 4: 部長
}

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
  }
}

export function transfer(employee: Employee, departmentId: string): Employee {
  return { ...employee, departmentId }
}
