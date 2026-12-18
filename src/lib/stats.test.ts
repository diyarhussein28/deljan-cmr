import { describe, expect, it } from 'vitest'
import { makeRow } from './fixtures'
import { folderCounts, monthStats } from './stats'

describe('monthStats', () => {
  const dec = new Date('2026-12-18T10:00:00+01:00')
  const closedDec = makeRow({ category: 'strom', status: 'abgeschlossen', closed_at: '2026-12-03T10:00:00+01:00', commission: 120, created_at: '2026-11-20T10:00:00Z' })
  const closedNov = makeRow({ category: 'strom', status: 'abgeschlossen', closed_at: '2026-11-28T10:00:00+01:00', commission: 80, created_at: '2026-11-10T10:00:00Z' })
  const openOld = makeRow({ category: 'gas', status: 'offen', commission: 50, created_at: '2026-10-01T10:00:00Z' })
  const openDec = makeRow({ category: 'gas', status: 'offen', commission: null, created_at: '2026-12-15T10:00:00Z' })
  const openJan = makeRow({ category: 'kfz', status: 'offen', created_at: '2027-01-05T10:00:00Z' })
  const rows = [closedDec, closedNov, openOld, openDec, openJan]

  it('counts closed by closing month and open pipeline up to month end', () => {
    const s = monthStats(rows, dec)
    expect(s.closed).toBe(1)
    expect(s.open).toBe(2)
    expect(s.newInMonth).toBe(1)
    expect(s.commissionClosed).toBe(120)
    expect(s.commissionOpen).toBe(50)
    expect(s.byCategory.strom).toEqual({ closed: 1, open: 0 })
    expect(s.byCategory.gas).toEqual({ closed: 0, open: 2 })
    expect(s.byCategory.kfz).toEqual({ closed: 0, open: 0 })
  })
  it('counts a contract closed at 23:30 on the last day in that month (local time)', () => {
    const late = makeRow({ status: 'abgeschlossen', closed_at: '2026-11-30T22:30:00Z' }) // 23:30 Berlin
    expect(monthStats([late], new Date('2026-11-15T12:00:00+01:00')).closed).toBe(1)
    expect(monthStats([late], dec).closed).toBe(0)
  })
})

describe('folderCounts', () => {
  it('counts per category and status', () => {
    const counts = folderCounts([
      makeRow({ category: 'strom', status: 'offen' }),
      makeRow({ category: 'strom', status: 'offen' }),
      makeRow({ category: 'strom', status: 'abgeschlossen' }),
    ])
    expect(counts['strom:offen']).toBe(2)
    expect(counts['strom:abgeschlossen']).toBe(1)
    expect(counts['gas:offen']).toBe(0)
  })
})
