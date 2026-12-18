import { addMonths, startOfMonth } from 'date-fns'
import { CATEGORIES } from './constants'
import type { Category, ContractRow, Status } from './types'

export interface MonthStats {
  /** Closed in this month (by closed_at). */
  closed: number
  /** Open pipeline: still open and created before the month ended. */
  open: number
  /** Contracts created in this month. */
  newInMonth: number
  commissionClosed: number
  commissionOpen: number
  premiumClosed: number
  byCategory: Record<Category, { closed: number; open: number }>
}

export function monthStats(rows: ContractRow[], month: Date): MonthStats {
  const start = startOfMonth(month).getTime()
  const end = addMonths(startOfMonth(month), 1).getTime()
  const byCategory = Object.fromEntries(
    CATEGORIES.map((c) => [c.key, { closed: 0, open: 0 }]),
  ) as MonthStats['byCategory']
  const s: MonthStats = {
    closed: 0,
    open: 0,
    newInMonth: 0,
    commissionClosed: 0,
    commissionOpen: 0,
    premiumClosed: 0,
    byCategory,
  }
  for (const r of rows) {
    const created = new Date(r.created_at).getTime()
    if (created >= start && created < end) s.newInMonth += 1
    if (r.status === 'abgeschlossen' && r.closed_at) {
      const closed = new Date(r.closed_at).getTime()
      if (closed >= start && closed < end) {
        s.closed += 1
        s.commissionClosed += r.commission ?? 0
        s.premiumClosed += r.premium_amount ?? 0
        byCategory[r.category].closed += 1
      }
    } else if (r.status === 'offen' && created < end) {
      s.open += 1
      s.commissionOpen += r.commission ?? 0
      byCategory[r.category].open += 1
    }
  }
  return s
}

export type FolderKey = `${Category}:${Status}`

export function folderCounts(rows: ContractRow[]): Record<FolderKey, number> {
  const counts = {} as Record<FolderKey, number>
  for (const c of CATEGORIES) {
    counts[`${c.key}:offen`] = 0
    counts[`${c.key}:abgeschlossen`] = 0
  }
  for (const r of rows) counts[`${r.category}:${r.status}`] += 1
  return counts
}
