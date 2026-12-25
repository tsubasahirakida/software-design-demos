export type Employee = { id: string; name: string; manager: string }

// 組織の側の保存先。上長は、ここが正
export function createEmployees() {
  const employees = new Map<string, Employee>([
    ['sato', { id: 'sato', name: '佐藤', manager: 'suzuki' }],
  ])
  return {
    find: (id: string): Employee => structuredClone(employees.get(id)!),
    save: (employee: Employee) =>
      employees.set(employee.id, structuredClone(employee)),
  }
}
