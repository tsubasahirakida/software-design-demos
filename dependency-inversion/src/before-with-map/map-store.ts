export type Report = Readonly<{
  id: string
  applicantId: string
  status: 'submitted' | 'approved'
}>

const reports = new Map<string, Report>()

export const findReport = (id: string): Report | undefined => reports.get(id)

export function saveReport(report: Report): void {
  reports.set(report.id, report)
}
