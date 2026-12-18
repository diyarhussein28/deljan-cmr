import { describe, expect, it } from 'vitest'
import { formatDate, formatDateTime, formatEUR, parseMoney, relativeDay } from './format'

describe('money', () => {
  it('formats EUR the German way', () => {
    expect(formatEUR(1234.5)).toBe('1.234,50 €')
    expect(formatEUR(0)).toBe('0,00 €')
    expect(formatEUR(null)).toBe('—')
  })
  it.each([
    ['1.234,50', 1234.5],
    ['1234,5', 1234.5],
    ['12.5', 12.5],
    ['1.234', 1234],
    ['  89 €', 89],
    ['', null],
    ['   ', null],
  ])('parseMoney(%j) → %j', (input, expected) => {
    expect(parseMoney(input)).toBe(expected)
  })
  it('returns NaN for text that is not a number', () => {
    expect(parseMoney('abc')).toBeNaN()
  })
})

describe('dates', () => {
  it('formats dates as dd.MM.yyyy and times as HH:mm in local (Berlin) time', () => {
    expect(formatDate('2026-12-18T23:30:00Z')).toBe('19.12.2026')
    expect(formatDateTime('2026-07-01T08:05:00Z')).toBe('01.07.2026 10:05')
    expect(formatDate(null)).toBe('—')
  })
  it('describes days relative to today in German', () => {
    const now = new Date('2026-12-18T10:00:00+01:00')
    expect(relativeDay('2026-12-18T20:00:00+01:00', now)).toBe('Heute')
    expect(relativeDay('2026-12-19T08:00:00+01:00', now)).toBe('Morgen')
    expect(relativeDay('2026-12-17T08:00:00+01:00', now)).toBe('Gestern')
    expect(relativeDay('2026-12-15T08:00:00+01:00', now)).toBe('vor 3 Tagen')
    expect(relativeDay('2026-12-23T08:00:00+01:00', now)).toBe('in 5 Tagen')
  })
})
