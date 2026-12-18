import { Download, FileSpreadsheet, FileText, Printer } from 'lucide-react'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { downloadText, fileStamp } from '../lib/download'
import { errorMessage } from '../lib/errors'
import { toCsv } from '../lib/export/csv'
import { downloadXlsx } from '../lib/export/xlsx'
import type { ContractRow } from '../lib/types'
import { Button } from './ui/Button'
import { Menu } from './ui/Menu'

/** Excel / CSV / PDF for whatever list is on screen. `printQuery` reproduces it on /druck. */
export function ExportMenu({ rows, name, printQuery }: { rows: ContractRow[]; name: string; printQuery: string }) {
  const navigate = useNavigate()
  const base = `${name.replace(/[^\wäöüÄÖÜß-]+/g, '_')}_${fileStamp()}`

  return (
    <Menu
      trigger={(p) => (
        <Button {...p} icon={<Download className="size-4" />} disabled={rows.length === 0}>
          Exportieren
        </Button>
      )}
      items={[
        {
          label: 'Excel (.xlsx)',
          icon: <FileSpreadsheet className="size-4" />,
          onSelect: () => {
            downloadXlsx(rows, `${base}.xlsx`)
              .then(() => toast.success(`${rows.length} Verträge als Excel exportiert`))
              .catch((e) => toast.error(errorMessage(e)))
          },
        },
        {
          label: 'CSV (Excel-kompatibel)',
          icon: <FileText className="size-4" />,
          onSelect: () => {
            downloadText(toCsv(rows), `${base}.csv`, 'text/csv;charset=utf-8')
            toast.success(`${rows.length} Verträge als CSV exportiert`)
          },
        },
        {
          label: 'PDF / Drucken',
          icon: <Printer className="size-4" />,
          onSelect: () => navigate(`/druck?${printQuery}${printQuery ? '&' : ''}title=${encodeURIComponent(name)}`),
        },
      ]}
    />
  )
}
