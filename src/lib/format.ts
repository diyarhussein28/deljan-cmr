import { differenceInCalendarDays } from 'date-fns'

const eur = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' })
const eurShort = new Intl.NumberFormat('de-DE', {
  style: 'currency',
  currency: 'EUR',
  maximumFractionDigits: 0,
})

export function formatEUR(n: number | null | undefined): string {
  return n == null ? '—' : eur.format(n)
}

/** Whole euros, for dashboard figures. */
export function formatEURShort(n: number): string {
  return eurShort.format(n)
}

/**
 * Parses money typed the German way ("1.234,50") or with a decimal point ("12.5").
 * Empty input → null; anything that is not a number → NaN.
 */
export function parseMoney(input: string): number | null {
  const s = input.replace(/[\s€ ]/g, '')
  if (!s) return null
  let normalized: string
  if (s.includes(',')) normalized = s.replace(/\./g, '').replace(',', '.')
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) normalized = s.replace(/\./g, '')
  else normalized = s
  if (!/^-?\d+(\.\d+)?$/.test(normalized)) return Number.NaN
  return Number(normalized)
}

/** Value for a German-style money input field. */
export function moneyToInput(n: number | null | undefined): string {
  return n == null ? '' : String(n).replace('.', ',')
}

const pad = (n: number) => String(n).padStart(2, '0')

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—'
  const d = new Date(iso)
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`
}

export function formatTime(iso: string | null | undefined): string {
  if (!iso) return ''
  const d = new Date(iso)
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—'
  return `${formatDate(iso)} ${formatTime(iso)}`
}

/** "Heute" / "Morgen" / "Gestern" / "vor 3 Tagen" / "in 5 Tagen" */
export function relativeDay(iso: string, now: Date = new Date()): string {
  const diff = differenceInCalendarDays(new Date(iso), now)
  if (diff === 0) return 'Heute'
  if (diff === 1) return 'Morgen'
  if (diff === -1) return 'Gestern'
  return diff < 0 ? `vor ${-diff} Tagen` : `in ${diff} Tagen`
}

/** ISO → value for <input type="datetime-local"> in local time. */
export function toLocalInput(iso: string | null | undefined): string {
  if (!iso) return ''
  const d = new Date(iso)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** <input type="datetime-local"> value → ISO string (or null when empty). */
export function fromLocalInput(value: string): string | null {
  if (!value) return null
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? null : d.toISOString()
}

export function formatBytes(n: number | null | undefined): string {
  if (n == null) return ''
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`
  return `${(n / 1024 / 1024).toFixed(1).replace('.', ',')} MB`
}

const monthNames = [
  'Januar', 'Februar', 'März', 'April', 'Mai', 'Juni',
  'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember',
]

export function monthLabel(d: Date): string {
  return `${monthNames[d.getMonth()]} ${d.getFullYear()}`
}
