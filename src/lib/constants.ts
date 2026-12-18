import type { Category, ClientType, Status } from './types'

export interface CategoryMeta {
  key: Category
  /** Full name, e.g. "Krankenversicherung" */
  label: string
  /** Short name for folder labels and chips, e.g. "Kranken" */
  short: string
  /** Binder-spine colour */
  color: string
}

export const CATEGORIES: CategoryMeta[] = [
  { key: 'strom', label: 'Strom', short: 'Strom', color: '#E0A100' },
  { key: 'gas', label: 'Gas', short: 'Gas', color: '#2F6FED' },
  { key: 'kfz', label: 'Kfz-Versicherung', short: 'Kfz', color: '#5B6475' },
  { key: 'krankenversicherung', label: 'Krankenversicherung', short: 'Kranken', color: '#0FA3A3' },
  { key: 'invest', label: 'Investment', short: 'Invest', color: '#7A4FE0' },
  {
    key: 'haftpflicht_glas_sonstige',
    label: 'Haftpflicht / Glas / Sonstige',
    short: 'Sonstige',
    color: '#B45309',
  },
]

export const CATEGORY_BY_KEY = Object.fromEntries(CATEGORIES.map((c) => [c.key, c])) as Record<
  Category,
  CategoryMeta
>

export const STATUS_META: Record<Status, { label: string }> = {
  offen: { label: 'Offen' },
  abgeschlossen: { label: 'Abgeschlossen' },
}

export const CLIENT_TYPES: Record<ClientType, { label: string; folder: string }> = {
  privat: { label: 'Privat', folder: 'Privatkunden' },
  selbststaendig: { label: 'Selbständig', folder: 'Selbständige & Gewerbe' },
}

export const SUB_CATEGORY_SUGGESTIONS: Record<Category, string[]> = {
  strom: ['Ökostrom', 'Gewerbestrom', 'Wärmepumpe', 'Heizstrom'],
  gas: ['Gewerbegas', 'Biogas'],
  kfz: ['Haftpflicht', 'Teilkasko', 'Vollkasko', 'Motorrad'],
  krankenversicherung: ['GKV', 'PKV', 'Zusatzversicherung', 'Zahnzusatz', 'Pflege'],
  invest: ['ETF-Sparplan', 'Fonds', 'Altersvorsorge', 'Riester', 'Rürup', 'bAV'],
  haftpflicht_glas_sonstige: [
    'Haftpflicht',
    'Glasversicherung',
    'Hausrat',
    'Wohngebäude',
    'Rechtsschutz',
    'Unfall',
    'Tierhalterhaftpflicht',
  ],
}

export function folderLabel(category: Category, status: Status): string {
  return `${CATEGORY_BY_KEY[category].label} – ${STATUS_META[status].label}`
}
