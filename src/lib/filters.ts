import { CATEGORY_BY_KEY } from './constants'
import { followUpBucket } from './followups'
import { phoneMatches } from './phone'
import type { Category, Client, ClientType, ContractRow, Status } from './types'

export type FollowUpFilter = 'overdue' | 'today' | 'week' | 'any'
export type SortKey = 'newest' | 'followup' | 'commission' | 'name'

export interface ContractFilter {
  q?: string
  clientType?: ClientType
  category?: Category
  status?: Status
  provider?: string
  followUp?: FollowUpFilter
  sort?: SortKey
}

const CLIENT_TYPES: ClientType[] = ['privat', 'selbststaendig']
const STATUSES: Status[] = ['offen', 'abgeschlossen']
const FOLLOW_UPS: FollowUpFilter[] = ['overdue', 'today', 'week', 'any']
const SORTS: SortKey[] = ['newest', 'followup', 'commission', 'name']

const lower = (s: string | null | undefined) => (s ?? '').toLocaleLowerCase('de-DE')

function tokens(q: string): string[] {
  return lower(q).split(/\s+/).filter(Boolean)
}

/** Every word of the query must match the name, phone, contract number, provider or sub-category. */
export function rowMatchesQuery(row: ContractRow, q: string): boolean {
  const words = tokens(q)
  if (!words.length) return true
  const haystack = [row.client.full_name, row.contract_number, row.provider_name, row.sub_category]
    .map(lower)
    .join(' ')
  return words.every((w) => haystack.includes(w) || phoneMatches(w, row.client.phone)) ||
    phoneMatches(q, row.client.phone)
}

export function clientMatchesQuery(client: Client, q: string): boolean {
  const words = tokens(q)
  if (!words.length) return true
  const haystack = [client.full_name, client.email, client.address].map(lower).join(' ')
  return words.every((w) => haystack.includes(w) || phoneMatches(w, client.phone)) ||
    phoneMatches(q, client.phone)
}

export function filterContracts(
  rows: ContractRow[],
  f: ContractFilter,
  now: Date = new Date(),
): ContractRow[] {
  const provider = f.provider ? lower(f.provider.trim()) : ''
  return rows.filter((r) => {
    if (f.clientType && r.client.client_type !== f.clientType) return false
    if (f.category && r.category !== f.category) return false
    if (f.status && r.status !== f.status) return false
    if (provider && lower(r.provider_name).trim() !== provider) return false
    if (f.followUp) {
      const bucket = followUpBucket(r, now)
      if (!bucket) return false
      if (f.followUp === 'overdue' && bucket !== 'overdue') return false
      if (f.followUp === 'today' && bucket !== 'today') return false
      if (f.followUp === 'week' && bucket !== 'today' && bucket !== 'week') return false
    }
    if (f.q && !rowMatchesQuery(r, f.q)) return false
    return true
  })
}

const time = (iso: string | null) => (iso ? new Date(iso).getTime() : null)

export function sortContracts(rows: ContractRow[], sort: SortKey = 'newest'): ContractRow[] {
  const copy = [...rows]
  switch (sort) {
    case 'followup':
      return copy.sort((a, b) => {
        const ta = time(a.follow_up_done ? null : a.follow_up_at)
        const tb = time(b.follow_up_done ? null : b.follow_up_at)
        if (ta == null && tb == null) return 0
        if (ta == null) return 1
        if (tb == null) return -1
        return ta - tb
      })
    case 'commission':
      return copy.sort((a, b) => {
        if (a.commission == null && b.commission == null) return 0
        if (a.commission == null) return 1
        if (b.commission == null) return -1
        return b.commission - a.commission
      })
    case 'name':
      return copy.sort((a, b) => a.client.full_name.localeCompare(b.client.full_name, 'de'))
    default:
      return copy.sort((a, b) => b.created_at.localeCompare(a.created_at))
  }
}

export function filterFromParams(p: URLSearchParams): ContractFilter {
  const f: ContractFilter = {}
  const q = p.get('q')
  if (q && q.trim()) f.q = q
  const type = p.get('type') as ClientType | null
  if (type && CLIENT_TYPES.includes(type)) f.clientType = type
  const cat = p.get('cat') as Category | null
  if (cat && cat in CATEGORY_BY_KEY) f.category = cat
  const status = p.get('status') as Status | null
  if (status && STATUSES.includes(status)) f.status = status
  const provider = p.get('provider')?.trim()
  if (provider) f.provider = provider
  const fu = p.get('fu') as FollowUpFilter | null
  if (fu && FOLLOW_UPS.includes(fu)) f.followUp = fu
  const sort = p.get('sort') as SortKey | null
  if (sort && SORTS.includes(sort)) f.sort = sort
  return f
}

export function filterToParams(f: ContractFilter): URLSearchParams {
  const p = new URLSearchParams()
  if (f.q) p.set('q', f.q)
  if (f.clientType) p.set('type', f.clientType)
  if (f.category) p.set('cat', f.category)
  if (f.status) p.set('status', f.status)
  if (f.provider) p.set('provider', f.provider)
  if (f.followUp) p.set('fu', f.followUp)
  if (f.sort) p.set('sort', f.sort)
  return p
}

export function isFilterEmpty(f: ContractFilter): boolean {
  return !f.q && !f.clientType && !f.category && !f.status && !f.provider && !f.followUp
}
