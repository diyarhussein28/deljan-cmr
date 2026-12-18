import { CATEGORY_BY_KEY, CLIENT_TYPES, STATUS_META } from '../constants'
import { formatDate, formatDateTime } from '../format'
import type { ContractRow } from '../types'

export interface ExportColumn {
  header: string
  width: number
  kind: 'text' | 'money' | 'date'
  value: (r: ContractRow) => string | number | null
}

/** One definition shared by CSV, Excel and the PDF/print view. */
export const EXPORT_COLUMNS: ExportColumn[] = [
  { header: 'Kunde', width: 26, kind: 'text', value: (r) => r.client.full_name },
  { header: 'Kundentyp', width: 12, kind: 'text', value: (r) => CLIENT_TYPES[r.client.client_type].label },
  { header: 'Telefon', width: 18, kind: 'text', value: (r) => r.client.phone },
  { header: 'E-Mail', width: 24, kind: 'text', value: (r) => r.client.email },
  { header: 'Adresse', width: 28, kind: 'text', value: (r) => r.client.address },
  { header: 'Sparte', width: 20, kind: 'text', value: (r) => CATEGORY_BY_KEY[r.category].label },
  { header: 'Unterkategorie', width: 16, kind: 'text', value: (r) => r.sub_category },
  { header: 'Status', width: 14, kind: 'text', value: (r) => STATUS_META[r.status].label },
  { header: 'Anbieter', width: 18, kind: 'text', value: (r) => r.provider_name },
  { header: 'Vertragsnummer', width: 18, kind: 'text', value: (r) => r.contract_number },
  { header: 'Beitrag (€)', width: 12, kind: 'money', value: (r) => r.premium_amount },
  { header: 'Provision (€)', width: 12, kind: 'money', value: (r) => r.commission },
  {
    header: 'Wiedervorlage',
    width: 17,
    kind: 'text',
    value: (r) => (r.follow_up_at && !r.follow_up_done ? formatDateTime(r.follow_up_at) : null),
  },
  { header: 'Angelegt am', width: 12, kind: 'date', value: (r) => formatDate(r.created_at) },
  { header: 'Abgeschlossen am', width: 16, kind: 'date', value: (r) => (r.closed_at ? formatDate(r.closed_at) : null) },
  { header: 'Notizen', width: 40, kind: 'text', value: (r) => r.notes },
]
