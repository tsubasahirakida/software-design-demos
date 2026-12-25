export type Requester = (
  path: string,
  init?: RequestInit,
) => Response | Promise<Response>

export const applicant = { 'x-user-id': 'sato' }
export const manager = { 'x-user-id': 'suzuki', 'x-role': 'manager' }
export const accounting = { 'x-user-id': 'takahashi', 'x-role': 'accounting' }

export function post(
  headers: Record<string, string>,
  body?: unknown,
): RequestInit {
  return {
    method: 'POST',
    headers: { ...headers, 'content-type': 'application/json' },
    body: body === undefined ? null : JSON.stringify(body),
  }
}

export async function approvalTrace(request: Requester, amount = 1200) {
  const trace: { path: string; status: number; body: string }[] = []

  async function record(path: string, init?: RequestInit) {
    const response = await request(path, init)
    const body = await response.text()
    trace.push({ path, status: response.status, body })
  }

  await record('/reports', post(applicant))
  await record(
    '/reports/1/items',
    post(applicant, {
      date: '2026-12-01',
      category: 'transport',
      amount,
      memo: '客先への往復',
    }),
  )
  await record('/reports/1/submit', post(applicant))
  await record(
    '/reports/1/approve',
    post({ ...applicant, 'x-role': 'manager' }),
  )
  await record('/reports/1/approve', post(manager))
  if (amount >= 100_000) {
    await record('/reports')
    await record('/reports/1/approve', post(accounting))
  }
  await record('/reports/1/pay', post(accounting))
  await record('/reports')
  return trace
}
