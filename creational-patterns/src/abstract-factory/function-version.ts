// 同じことを、作る関数をまとめたオブジェクトで書いた版
import {
  databaseStore,
  mailNotifier,
  memoryStore,
  recordingNotifier,
  type Notifier,
  type ReportStore,
} from '../shared.js'

export type Infrastructure = {
  createNotifier: () => Notifier
  createStore: () => ReportStore
}

export const production = (log: (line: string) => void): Infrastructure => ({
  createNotifier: () => mailNotifier(log),
  createStore: () => databaseStore(log),
})

export const testing = (sent: string[]): Infrastructure => ({
  createNotifier: () => recordingNotifier(sent),
  createStore: memoryStore,
})
