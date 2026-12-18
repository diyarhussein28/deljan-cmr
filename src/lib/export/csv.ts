import type { ContractRow } from '../types'
import { EXPORT_COLUMNS } from './columns'

const money = new Intl.NumberFormat('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: false })

function cell(v: string | number | null, kind: string): string {
  if (v == null || v === '') return ''
  const s = kind === 'money' && typeof v === 'number' ? money.format(v) : String(v)
  return /[;"\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

/** CSV for German Excel: UTF-8 BOM, ";" separator, comma decimals, CRLF. */
export function toCsv(rows: ContractRow[]): string {
  const head = EXPORT_COLUMNS.map((c) => c.header).join(';')
  const body = rows.map((r) => EXPORT_COLUMNS.map((c) => cell(c.value(r), c.kind)).join(';'))
  return '\uFEFF' + [head, ...body].join('\r\n')
}
