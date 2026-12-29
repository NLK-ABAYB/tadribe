/** Reads a CSV typed in Excel or exported from another tool (; , or tab). */
export function parseCsv(input: string): string[][] {
  const text = input.replace(/^\uFEFF/, '')
  const delimiter = detectDelimiter(text)
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let quoted = false

  const endRow = () => {
    row.push(cell.trim())
    if (row.some(Boolean)) rows.push(row)
    row = []
    cell = ''
  }

  for (let i = 0; i < text.length; i++) {
    const char = text[i]
    if (quoted) {
      if (char !== '"') cell += char
      else if (text[i + 1] === '"') {
        cell += '"'
        i++
      } else quoted = false
    } else if (char === '"' && cell.trim() === '') {
      cell = ''
      quoted = true
    } else if (char === delimiter) {
      row.push(cell.trim())
      cell = ''
    } else if (char === '\n') endRow()
    else if (char !== '\r') cell += char
  }
  endRow()
  return rows
}

function detectDelimiter(text: string): string {
  const header = text.trimStart().split('\n', 1)[0].replace(/"[^"]*"/g, '')
  const count = (delimiter: string) => header.split(delimiter).length
  return [';', ',', '\t'].reduce((best, candidate) => (count(candidate) > count(best) ? candidate : best))
}

/** Semicolons and a BOM so that a French Excel opens the file correctly. */
export function toCsv(rows: (string | number | null | undefined)[][]): string {
  const cell = (value: string | number | null | undefined) => {
    let text = String(value ?? '')
    // Excel would run a cell starting with one of these as a formula.
    if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`
    return /[";\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
  }
  return `\uFEFF${rows.map((row) => row.map(cell).join(';')).join('\r\n')}\r\n`
}

/** Excel saves "CSV" as Windows-1252, other tools as UTF-8. */
export function decodeCsv(bytes: ArrayBuffer): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    return new TextDecoder('windows-1252').decode(bytes)
  }
}

const normalize = (text: string) =>
  text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '')

export interface CsvColumn<Field extends string> {
  field: Field
  header: string
  aliases?: string[]
}

/** Turns the table into records, matching columns by name whatever their order. */
export function readRecords<Field extends string>(
  rows: string[][],
  columns: CsvColumn<Field>[],
): { records: Record<Field, string>[]; found: Field[] } {
  const headers = (rows[0] ?? []).map(normalize)
  const positions = columns.map(({ field, header, aliases = [] }) => ({
    field,
    position: headers.findIndex((h) => [header, ...aliases].map(normalize).includes(h)),
  }))
  return {
    found: positions.filter(({ position }) => position >= 0).map(({ field }) => field),
    records: rows.slice(1).map(
      (row) =>
        Object.fromEntries(
          // The apostrophe is the one toCsv adds in front of "+33…".
          positions.map(({ field, position }) => [field, (row[position] ?? '').replace(/^'(?=[=+\-@])/, '')]),
        ) as Record<Field, string>,
    ),
  }
}
