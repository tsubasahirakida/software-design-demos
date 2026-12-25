import { employeeId } from '../domain/model/ids.js'
import type { SupervisorDirectory } from '../domain/services/ports.js'

// 組織のコンテキストの代わりの固定の表。本物は腐敗防止層で翻訳する
export function createSupervisors(
  table: Record<string, string>,
): SupervisorDirectory {
  const supervisors = new Map(Object.entries(table))
  return {
    supervisorOf(applicantId) {
      const supervisor = supervisors.get(applicantId)
      return Promise.resolve(
        supervisor === undefined ? undefined : employeeId(supervisor),
      )
    },
  }
}
