// ほかのサービスの HTTP API を、経費申請の言葉の窓口に合わせる（腐敗防止層）
import { randomUUID } from 'node:crypto'
import type { Call } from '../../../platform/call.js'
import { RemoteError } from '../../../platform/call.js'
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
      throw new RemoteError('organization', '応答の形が違います', false)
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
      throw new RemoteError('organization', '応答の形が違います', false)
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

// 比べるための形。1人ずつ聞くので、呼び出しが人数ぶんになる（N+1）
export function createApplicantNamesOneByOne(call: Call): ApplicantNames {
  const namesOf = createApplicantNames(call)
  return async (ids) => {
    const names = new Map<string, string>()
    for (const id of ids) {
      for (const [key, name] of await namesOf([id])) names.set(key, name)
    }
    return names
  }
}

// 仲介役に預ける。誰が受け取るかは、ここでは知らない
const publish = (call: Call, topic: string, message: unknown) =>
  call('broker', 'POST', `/topics/${topic}/messages`, message)

export function createNotifier(call: Call): Notifier {
  return {
    async send(to, message) {
      // 同じ依頼が2回届いても分かるように、ID を付ける
      await publish(call, 'notification.requested', {
        messageId: randomUUID(),
        to,
        message,
      })
    },
  }
}

export function createPaymentRequests(call: Call) {
  return async (event: PublishedReportApproved) => {
    await publish(call, event.type, event)
  }
}

// 比べるための形。仲介役を通さず、支払いを直接呼ぶ
export function createDirectPaymentRequests(call: Call) {
  return async (event: PublishedReportApproved) => {
    await call('payment', 'POST', '/events/report-approved', event)
  }
}
