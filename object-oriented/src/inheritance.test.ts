import { describe, expect, it } from 'vitest'
import { trainingReport as composedChanged } from './composition-with-change/kinds.js'
import { trainingReport, travelReport } from './composition/kinds.js'
import { TravelReport as BrokenTravelReport } from './inheritance-parent-changed/travel.js'
import { TrainingReport as ChangedTrainingReport } from './inheritance-with-change/training.js'
import { TrainingReport } from './inheritance/training.js'
import { TravelReport } from './inheritance/travel.js'

const lodging = (amount: number) => ({
  date: '2026-12-01',
  category: 'lodging' as const,
  amount,
})

describe.each([
  ['継承', () => new TravelReport(), () => new TrainingReport()],
  ['合成', travelReport, trainingReport],
])('%s', (_name, travel, training) => {
  it('1件15,000円を超える宿泊費は、まとめて足しても断る', () => {
    expect(() => travel().addItem(lodging(20_000))).toThrow('15,000円')
    expect(() => training().addItems([lodging(20_000)])).toThrow('15,000円')
  })
})

describe.each([
  ['継承', () => new ChangedTrainingReport()],
  ['合成', composedChanged],
])('変更後の%s', (_name, training) => {
  it('同じ日の合計が15,000円を超える宿泊費を断る', () => {
    const report = training()
    report.addItem(lodging(10_000))
    expect(() => report.addItem(lodging(6_000))).toThrow('1日15,000円')
  })
})

describe('壊れやすい基底クラス', () => {
  it('親の addItems を書き換えると、子の上限が効かなくなる', () => {
    const report = new BrokenTravelReport()
    report.addItems([lodging(30_000)])
    expect(report.total).toBe(30_000)
  })
})
