// Template Method を継承で書いた版
export type Row = { id: string; total: number }

export abstract class ReportExporter {
  // 骨組み：順番はここで決まり、子クラスは中身だけを書く
  export(rows: Row[]): string {
    const body = rows.map((row) => this.formatRow(row)).join(this.separator())
    return this.header() + body + this.footer()
  }

  protected abstract header(): string
  protected abstract formatRow(row: Row): string
  protected abstract separator(): string
  protected abstract footer(): string
}

export class CsvExporter extends ReportExporter {
  protected header(): string {
    return 'id,total\n'
  }

  protected formatRow(row: Row): string {
    return `${row.id},${row.total}`
  }

  protected separator(): string {
    return '\n'
  }

  protected footer(): string {
    return '\n'
  }
}

export class JsonExporter extends ReportExporter {
  protected header(): string {
    return '['
  }

  protected formatRow(row: Row): string {
    return JSON.stringify(row)
  }

  protected separator(): string {
    return ','
  }

  protected footer(): string {
    return ']'
  }
}
