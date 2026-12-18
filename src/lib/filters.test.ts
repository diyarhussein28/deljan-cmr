import { describe, expect, it } from 'vitest'
import { makeRow } from './fixtures'
import { filterContracts, filterFromParams, filterToParams, sortContracts } from './filters'

const now = new Date('2026-12-18T10:00:00+01:00')

describe('filterContracts', () => {
  const a = makeRow({ category: 'strom', status: 'offen' }, { client_type: 'selbststaendig', full_name: 'Müller GmbH' })
  const b = makeRow({ category: 'strom', status: 'abgeschlossen', closed_at: '2026-12-05T10:00:00Z' }, { client_type: 'selbststaendig' })
  const c = makeRow({ category: 'gas', status: 'offen' }, { client_type: 'selbststaendig' })
  const d = makeRow({ category: 'strom', status: 'offen' }, { client_type: 'privat', full_name: 'Ahmed Ali', phone: '+49 151 2223334' })
  const e = makeRow({ category: 'kfz', contract_number: 'KFZ-889911', provider_name: 'HUK-Coburg' })
  const rows = [a, b, c, d, e]

  it('combines client type + category + status (Selbständig + Strom + offen)', () => {
    expect(filterContracts(rows, { clientType: 'selbststaendig', category: 'strom', status: 'offen' }, now)).toEqual([a])
  })
  it('searches by name, phone in any format, contract number and provider', () => {
    expect(filterContracts(rows, { q: 'müller' }, now)).toEqual([a])
    expect(filterContracts(rows, { q: 'ahmed' }, now)).toEqual([d])
    expect(filterContracts(rows, { q: '0151 2223' }, now)).toEqual([d])
    expect(filterContracts(rows, { q: 'kfz-8899' }, now)).toEqual([e])
    expect(filterContracts(rows, { q: 'huk' }, now)).toEqual([e])
  })
  it('requires every search word to match', () => {
    expect(filterContracts(rows, { q: 'müller gmbh' }, now)).toEqual([a])
    expect(filterContracts(rows, { q: 'müller huk' }, now)).toEqual([])
  })
  it('filters by follow-up bucket', () => {
    const late = makeRow({ follow_up_at: '2026-12-10T09:00:00+01:00' })
    const today = makeRow({ follow_up_at: '2026-12-18T16:00:00+01:00' })
    const done = makeRow({ follow_up_at: '2026-12-10T09:00:00+01:00', follow_up_done: true })
    const all = [late, today, done]
    expect(filterContracts(all, { followUp: 'overdue' }, now)).toEqual([late])
    expect(filterContracts(all, { followUp: 'today' }, now)).toEqual([today])
    expect(filterContracts(all, { followUp: 'any' }, now)).toEqual([late, today])
  })
})

describe('sortContracts', () => {
  it('sorts by follow-up ascending with empty dates last', () => {
    const x = makeRow({ follow_up_at: '2026-12-20T09:00:00Z' })
    const y = makeRow({ follow_up_at: null })
    const z = makeRow({ follow_up_at: '2026-12-19T09:00:00Z' })
    expect(sortContracts([x, y, z], 'followup')).toEqual([z, x, y])
  })
  it('sorts by commission descending with empty values last', () => {
    const x = makeRow({ commission: 50 })
    const y = makeRow({ commission: null })
    const z = makeRow({ commission: 300 })
    expect(sortContracts([x, y, z], 'commission')).toEqual([z, x, y])
  })
})

describe('URL params', () => {
  it('round-trips a filter and drops invalid values', () => {
    const f = { q: 'müller', clientType: 'privat', category: 'gas', status: 'offen', followUp: 'week', sort: 'name' } as const
    expect(filterFromParams(filterToParams(f))).toEqual(f)
    expect(filterFromParams(new URLSearchParams('cat=bogus&status=zu&type=x'))).toEqual({})
  })
})
