export function createReportStore<Snapshot extends { id: string }>() {
  const reports = new Map<string, Snapshot>()

  return {
    nextId: (): string => String(reports.size + 1),
    findById: (id: string): Snapshot | undefined =>
      structuredClone(reports.get(id)),
    findAll: (): Snapshot[] => structuredClone([...reports.values()]),
    save: (snapshot: Snapshot): void => {
      reports.set(snapshot.id, structuredClone(snapshot))
    },
  }
}

export type ReportStore<Snapshot extends { id: string }> = ReturnType<
  typeof createReportStore<Snapshot>
>
