// 組織モジュールの公開 API を、経費申請の言葉の窓口に合わせる
import type { OrganizationApi } from '../../organization/index.js'
import { employeeId } from '../domain/model/ids.js'
import type { SupervisorDirectory } from '../domain/services/ports.js'

export function createSupervisorDirectory(
  organization: Pick<OrganizationApi, 'supervisorOf'>,
): SupervisorDirectory {
  return {
    async supervisorOf(applicantId) {
      const supervisor = await organization.supervisorOf(applicantId)
      return supervisor === undefined ? undefined : employeeId(supervisor)
    },
  }
}
