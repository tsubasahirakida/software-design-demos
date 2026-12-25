// SQL に出てくるテーブル名を拾い、持ち主の接頭辞がないものを探す
import { readdirSync, readFileSync } from 'node:fs'
import { join, sep } from 'node:path'

// このデモの SQL はキーワードを大文字、テーブル名を小文字で書いている
const TABLE =
  /\b(?:FROM|JOIN|INTO|UPDATE|REFERENCES|TABLE IF NOT EXISTS)\s+([a-z_]+)/g

export function foreignTables(packagesDir: string): string[] {
  const files = readdirSync(packagesDir).flatMap((name) =>
    readdirSync(join(packagesDir, name, 'src'), {
      recursive: true,
      encoding: 'utf8',
    }).map((file) => join(name, 'src', file)),
  )
  return files
    .filter((file) => file.endsWith('.ts'))
    .flatMap((file) => {
      const owner = file.split(sep)[0]
      const source = readFileSync(join(packagesDir, file), 'utf8')
      return [...source.matchAll(TABLE)]
        .map((match) => match[1] ?? '')
        .filter((table) => !table.startsWith(`${owner}_`))
        .map((table) => `${file}: ${table}`)
    })
    .sort()
}
