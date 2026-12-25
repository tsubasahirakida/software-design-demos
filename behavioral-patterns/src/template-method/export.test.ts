import { describe, expect, it } from 'vitest'
import { CsvExporter, JsonExporter } from './class-version.js'
import { csv, exportRows, json } from './function-version.js'

const rows = [
  { id: '1', total: 1200 },
  { id: '2', total: 800 },
]

describe('Template Method', () => {
  it('クラスの版と関数の版は、同じ出力になる', () => {
    expect(new CsvExporter().export(rows)).toBe(exportRows(rows, csv))
    expect(new JsonExporter().export(rows)).toBe(exportRows(rows, json))
  })

  it('CSV と JSON を書き出す', () => {
    expect(exportRows(rows, csv)).toBe('id,total\n1,1200\n2,800\n')
    expect(JSON.parse(exportRows(rows, json))).toEqual(rows)
  })
})
