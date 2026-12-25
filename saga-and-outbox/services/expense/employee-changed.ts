// 組織から届く出来事の形を、受け取る側で定義して確かめる
export type EmployeeChanged = {
  employeeId: string
  name: string
  supervisorId: string | null
  revision: number
}

export function parseEmployeeChanged(
  body: unknown,
): EmployeeChanged | undefined {
  if (
    typeof body !== 'object' ||
    body === null ||
    !('type' in body) ||
    !('version' in body) ||
    !('employeeId' in body) ||
    !('name' in body) ||
    !('supervisorId' in body) ||
    !('revision' in body) ||
    body.type !== 'organization.employee_changed' ||
    body.version !== 1 ||
    typeof body.employeeId !== 'string' ||
    typeof body.name !== 'string' ||
    (typeof body.supervisorId !== 'string' && body.supervisorId !== null) ||
    typeof body.revision !== 'number'
  ) {
    return undefined
  }
  const { employeeId, name, supervisorId, revision } = body
  return { employeeId, name, supervisorId, revision }
}
