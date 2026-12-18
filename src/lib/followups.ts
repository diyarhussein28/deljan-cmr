import { addDays, startOfDay } from 'date-fns'
import type { ContractRow } from './types'

export type FollowUpBucket = 'overdue' | 'today' | 'week' | 'later'

/** Which group an open, not-done follow-up belongs to (local calendar days); null otherwise. */
export function followUpBucket(row: ContractRow, now: Date = new Date()): FollowUpBucket | null {
  if (row.status !== 'offen' || !row.follow_up_at || row.follow_up_done) return null
  const due = new Date(row.follow_up_at).getTime()
  const today = startOfDay(now)
  if (due < today.getTime()) return 'overdue'
  if (due < addDays(today, 1).getTime()) return 'today'
  if (due < addDays(today, 7).getTime()) return 'week'
  return 'later'
}

export interface FollowUpGroups {
  overdue: ContractRow[]
  today: ContractRow[]
  week: ContractRow[]
  later: ContractRow[]
}

export function groupFollowUps(rows: ContractRow[], now: Date = new Date()): FollowUpGroups {
  const groups: FollowUpGroups = { overdue: [], today: [], week: [], later: [] }
  for (const row of rows) {
    const bucket = followUpBucket(row, now)
    if (bucket) groups[bucket].push(row)
  }
  const byDue = (a: ContractRow, b: ContractRow) =>
    new Date(a.follow_up_at!).getTime() - new Date(b.follow_up_at!).getTime()
  for (const list of Object.values(groups)) list.sort(byDue)
  return groups
}

/** True once the follow-up moment has passed. */
export function isPastDue(row: ContractRow, now: Date = new Date()): boolean {
  return !!row.follow_up_at && new Date(row.follow_up_at).getTime() <= now.getTime()
}

/** N days from today, keeping the time of day of `fromIso` (09:00 if none). */
export function snoozeTo(fromIso: string | null, days: number, now: Date = new Date()): Date {
  const target = addDays(startOfDay(now), days)
  if (fromIso) {
    const from = new Date(fromIso)
    target.setHours(from.getHours(), from.getMinutes(), 0, 0)
  } else {
    target.setHours(9, 0, 0, 0)
  }
  return target
}
