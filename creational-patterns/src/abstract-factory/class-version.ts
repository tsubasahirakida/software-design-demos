// Abstract Factory をクラスで書いた版
import {
  databaseStore,
  mailNotifier,
  memoryStore,
  recordingNotifier,
  type Notifier,
  type ReportStore,
} from '../shared.js'

// 通知と保存を、組で作る窓口
export interface Infrastructure {
  createNotifier(): Notifier
  createStore(): ReportStore
}

export class ProductionInfrastructure implements Infrastructure {
  readonly #log: (line: string) => void

  constructor(log: (line: string) => void) {
    this.#log = log
  }

  createNotifier(): Notifier {
    return mailNotifier(this.#log)
  }

  createStore(): ReportStore {
    return databaseStore(this.#log)
  }
}

export class TestInfrastructure implements Infrastructure {
  readonly sent: string[] = []

  createNotifier(): Notifier {
    return recordingNotifier(this.sent)
  }

  createStore(): ReportStore {
    return memoryStore()
  }
}
