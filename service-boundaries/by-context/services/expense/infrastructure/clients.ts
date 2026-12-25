// ほかのサービスの HTTP API を、経費申請の言葉の窓口に合わせる（腐敗防止層）
import type { Call } from '../../../../platform/call.js'
import { RemoteError } from '../../../../platform/call.js'
import type { ApplicantNames } from '../application/report-queries.js'
import { employeeId } from '../domain/model/ids.js'
import type { Notifier, SupervisorDirectory } from '../domain/services/ports.js'
import type { PublishedReportApproved } from '../published.js'

export function createSupervisorDirectory(call: Call): SupervisorDirectory {
  return {
    async supervisorOf(applicantId) {
      const path = `/employees/${applicantId}/supervisor`
      const body = await call('organization', 'GET', path)
      // 相手の返す形は、型では保証されない。ここで確かめる
      if (
        typeof body === 'object' &&
        body !== null &&
        'supervisorId' in body &&
        (typeof body.supervisorId === 'string' || body.supervisorId === null)
      ) {
        return body.supervisorId === null
          ? undefined
          : employeeId(body.supervisorId)
      }
      throw new RemoteError('organization', '応答の形が違います')
    },
  }
}

export function createApplicantNames(call: Call): ApplicantNames {
  return async (ids) => {
    const body = await call(
      'organization',
      'GET',
      `/employees?ids=${ids.join(',')}`,
    )
    if (!Array.isArray(body)) {
      throw new RemoteError('organization', '応答の形が違います')
    }
    const names = new Map<string, string>()
    for (const row of body as unknown[]) {
      if (
        typeof row === 'object' &&
        row !== null &&
        'id' in row &&
        'name' in row &&
        typeof row.id === 'string' &&
        typeof row.name === 'string'
      ) {
        names.set(row.id, row.name)
      }
    }
    return names
  }
}

export function createNotifier(call: Call): Notifier {
  return {
    async send(to, message) {
      await call('notification', 'POST', '/notifications', { to, message })
    },
  }
}

export function createPaymentRequests(call: Call) {
  return async (event: PublishedReportApproved) => {
    await call('payment', 'POST', '/payment-requests', event)
  }
}
