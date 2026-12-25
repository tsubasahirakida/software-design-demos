// 腐敗防止層：組織の Employee を、経費申請の Approver に翻訳する
import type { OrganizationService } from '../../organization/index.js'
import type { ApproverDirectory } from '../approver.js'

export function createApproverDirectory(
  organization: OrganizationService,
): ApproverDirectory {
  return {
    find(approverId, applicantId) {
      const applicant = organization.findEmployee(applicantId)
      const approver = organization.findEmployee(approverId)
      const supervisesApplicant =
        applicant !== undefined &&
        approver !== undefined &&
        approver.departmentId === applicant.departmentId &&
        approver.rank >= 3
      return { employeeId: approverId, supervisesApplicant }
    },
  }
}
