import type { Cell, Row } from 'write-excel-file/browser'
import type { ContractRow } from '../types'
import { EXPORT_COLUMNS } from './columns'

/** Loads the Excel writer only when someone actually exports. */
export async function downloadXlsx(rows: ContractRow[], fileName: string, sheet = 'Verträge') {
  const { default: writeXlsxFile } = await import('write-excel-file/browser')

  const header: Row = EXPORT_COLUMNS.map((c) => ({ value: c.header, fontWeight: 'bold' }))
  const data: Row[] = rows.map((r) =>
    EXPORT_COLUMNS.map((c): Cell => {
      const v = c.value(r)
      if (v == null || v === '') return null
      if (c.kind === 'money' && typeof v === 'number') return { value: v, type: Number, format: '#,##0.00 €' }
      return { value: String(v), type: String }
    }),
  )
  await writeXlsxFile([header, ...data], {
    sheet: sheet.replace(/[\\/?*[\]:]/g, ' ').slice(0, 31),
    stickyRowsCount: 1,
    columns: EXPORT_COLUMNS.map((c) => ({ width: c.width })),
  }, { worker: false }).toFile(fileName)
}
