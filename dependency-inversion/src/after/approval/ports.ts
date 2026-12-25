import type { Report } from './report.js'

// 承認の側が「こういうものが要る」と決める。言葉は業務のもの
// ファイル名の port はヘキサゴナルの用語。ここでは「承認の側が決めた差し込み口」
export interface ReportRepository {
  findById(id: string): Report | undefined
  save(report: Report): void
}

export interface Notifier {
  send(to: string, message: string): void
}
