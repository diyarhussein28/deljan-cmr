import { describe, expect, it } from 'vitest'
import { makeRow } from './fixtures'
import { groupFollowUps, snoozeTo } from './followups'

const now = new Date('2026-12-18T10:00:00+01:00')

describe('groupFollowUps', () => {
  it('puts each open, not-done follow-up in the right bucket (local days)', () => {
    const yesterdayLate = makeRow({ follow_up_at: '2026-12-17T23:59:00+01:00' })
    const midnight = makeRow({ follow_up_at: '2026-12-18T00:00:00+01:00' })
    const tonight = makeRow({ follow_up_at: '2026-12-18T23:30:00+01:00' })
    const inThreeDays = makeRow({ follow_up_at: '2026-12-21T09:00:00+01:00' })
    const nextMonth = makeRow({ follow_up_at: '2027-01-20T09:00:00+01:00' })
    const closed = makeRow({ follow_up_at: '2026-12-18T12:00:00+01:00', status: 'abgeschlossen' })
    const done = makeRow({ follow_up_at: '2026-12-18T12:00:00+01:00', follow_up_done: true })
    const none = makeRow({ follow_up_at: null })

    const g = groupFollowUps([nextMonth, tonight, inThreeDays, midnight, yesterdayLate, closed, done, none], now)
    expect(g.overdue).toEqual([yesterdayLate])
    expect(g.today).toEqual([midnight, tonight])
    expect(g.week).toEqual([inThreeDays])
    expect(g.later).toEqual([nextMonth])
  })
})

describe('snoozeTo', () => {
  it('moves to N days from today keeping the original time of day', () => {
    expect(snoozeTo('2026-12-10T14:30:00+01:00', 1, now).toISOString()).toBe('2026-12-19T13:30:00.000Z')
  })
  it('uses 09:00 when there was no time before', () => {
    expect(snoozeTo(null, 3, now).toISOString()).toBe('2026-12-21T08:00:00.000Z')
  })
})
