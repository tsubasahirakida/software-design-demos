// 同じ骨組みに、違う部分を引数で渡して書いた版
export type Row = { id: string; total: number }

export type Format = {
  header: string
  formatRow: (row: Row) => string
  separator: string
  footer: string
}

export const exportRows = (rows: Row[], format: Format): string =>
  format.header +
  rows.map(format.formatRow).join(format.separator) +
  format.footer

export const csv: Format = {
  header: 'id,total\n',
  formatRow: (row) => `${row.id},${row.total}`,
  separator: '\n',
  footer: '\n',
}

export const json: Format = {
  header: '[',
  formatRow: (row) => JSON.stringify(row),
  separator: ',',
  footer: ']',
}
