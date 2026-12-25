// (b) GoF の形。状態ごとのクラスに、その状態でできる操作を書く
import { err, ok, type Result } from '../result.js'
import type { ActionError, Actor } from './common.js'

type Done = Result<void, ActionError>

interface State {
  readonly name: 'draft' | 'submitted' | 'approved' | 'rejected'
  submit(report: Report, by: Actor): Done
  approve(report: Report, by: Actor): Done
  reject(report: Report, by: Actor, reason: string): Done
  reopen(report: Report, by: Actor): Done
}

export class Report {
  readonly applicantId: string
  readonly total: number
  rejectReason: string | undefined
  #state: State = new Draft()

  constructor(applicantId: string, total: number) {
    this.applicantId = applicantId
    this.total = total
  }

  get status() {
    return this.#state.name
  }

  // 状態のクラスが、次の状態に切り替えるときに呼ぶ
  changeState(state: State): void {
    this.#state = state
  }

  submit(by: Actor): Done {
    return this.#state.submit(this, by)
  }

  approve(by: Actor): Done {
    return this.#state.approve(this, by)
  }

  reject(by: Actor, reason: string): Done {
    return this.#state.reject(this, by, reason)
  }

  reopen(by: Actor): Done {
    return this.#state.reopen(this, by)
  }
}

class Draft implements State {
  readonly name = 'draft'

  submit(report: Report, by: Actor): Done {
    if (report.applicantId !== by.userId) return err('not_applicant')
    report.changeState(new Submitted())
    return ok(undefined)
  }

  approve(_report: Report, by: Actor): Done {
    return err(by.role === 'manager' ? 'not_submitted' : 'not_manager')
  }

  reject(_report: Report, by: Actor): Done {
    return err(by.role === 'manager' ? 'not_submitted' : 'not_manager')
  }

  reopen(report: Report, by: Actor): Done {
    return err(
      report.applicantId === by.userId ? 'not_rejected' : 'not_applicant',
    )
  }
}

class Submitted implements State {
  readonly name = 'submitted'

  submit(report: Report, by: Actor): Done {
    return err(report.applicantId === by.userId ? 'not_draft' : 'not_applicant')
  }

  approve(report: Report, by: Actor): Done {
    if (by.role !== 'manager') return err('not_manager')
    if (report.applicantId === by.userId) return err('own_report')
    report.changeState(new Approved())
    return ok(undefined)
  }

  reject(report: Report, by: Actor, reason: string): Done {
    if (by.role !== 'manager') return err('not_manager')
    if (report.applicantId === by.userId) return err('own_report')
    report.rejectReason = reason
    report.changeState(new Rejected())
    return ok(undefined)
  }

  reopen(report: Report, by: Actor): Done {
    return err(
      report.applicantId === by.userId ? 'not_rejected' : 'not_applicant',
    )
  }
}

class Approved implements State {
  readonly name = 'approved'

  submit(report: Report, by: Actor): Done {
    return err(report.applicantId === by.userId ? 'not_draft' : 'not_applicant')
  }

  approve(_report: Report, by: Actor): Done {
    return err(by.role === 'manager' ? 'not_submitted' : 'not_manager')
  }

  reject(_report: Report, by: Actor): Done {
    return err(by.role === 'manager' ? 'not_submitted' : 'not_manager')
  }

  reopen(report: Report, by: Actor): Done {
    return err(
      report.applicantId === by.userId ? 'not_rejected' : 'not_applicant',
    )
  }
}

class Rejected implements State {
  readonly name = 'rejected'

  submit(report: Report, by: Actor): Done {
    return err(report.applicantId === by.userId ? 'not_draft' : 'not_applicant')
  }

  approve(_report: Report, by: Actor): Done {
    return err(by.role === 'manager' ? 'not_submitted' : 'not_manager')
  }

  reject(_report: Report, by: Actor): Done {
    return err(by.role === 'manager' ? 'not_submitted' : 'not_manager')
  }

  reopen(report: Report, by: Actor): Done {
    if (report.applicantId !== by.userId) return err('not_applicant')
    report.rejectReason = undefined
    report.changeState(new Draft())
    return ok(undefined)
  }
}
