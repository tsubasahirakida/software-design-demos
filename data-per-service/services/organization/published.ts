// 公表された言語：組織が、ほかのコンテキストに向けて約束する形
export type Employee = {
  id: string
  name: string
  supervisorId: string | null
  // 変えるたびに1増える。古い知らせを捨てるのに使う
  revision: number
}

export type EmployeeChanged = {
  type: 'organization.employee_changed'
  version: 1
  eventId: string
  employeeId: string
  name: string
  supervisorId: string | null
  revision: number
}

export function toEmployeeChanged(employee: Employee): EmployeeChanged {
  const { id, name, supervisorId, revision } = employee
  return {
    type: 'organization.employee_changed',
    version: 1,
    eventId: `employee/${id}/${revision}`,
    employeeId: id,
    name,
    supervisorId,
    revision,
  }
}
