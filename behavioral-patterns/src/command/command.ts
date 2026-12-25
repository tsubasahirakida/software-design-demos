// Command：操作を値にして、実行と記録を同じ場所で扱う
// 役割と本人の確認は省いている
import { err, ok, type Result } from '../result.js'
import { assertNever } from '../state/common.js'

export type Command =
  | { type: 'approve'; reportId: string; by: string }
  | { type: 'reject'; reportId: string; by: string; reason: string }

export type Status = 'submitted' | 'approved' | 'rejected'

export type CommandError = 'not_found' | 'not_submitted'

export type AuditEntry = {
  command: Command
  outcome: 'done' | CommandError
}

function apply(
  statuses: Map<string, Status>,
  command: Command,
): Result<Status, CommandError> {
  const status = statuses.get(command.reportId)
  if (!status) return err('not_found')
  if (status !== 'submitted') return err('not_submitted')

  switch (command.type) {
    case 'approve':
      return ok('approved')
    case 'reject':
      return ok('rejected')
    default:
      return assertNever(command)
  }
}

export function createExecutor(statuses: Map<string, Status>) {
  const audit: AuditEntry[] = []
  return {
    audit,
    // どの操作も、ここを通って記録される
    execute(command: Command): Result<Status, CommandError> {
      const result = apply(statuses, command)
      if (result.ok) statuses.set(command.reportId, result.value)
      audit.push({ command, outcome: result.ok ? 'done' : result.error })
      return result
    },
  }
}
