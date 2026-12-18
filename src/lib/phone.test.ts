import { describe, expect, it } from 'vitest'
import { normalizePhone, phoneMatches, telHref, waHref } from './phone'

describe('normalizePhone', () => {
  it.each([
    ['0176 1234567', '491761234567'],
    ['+49 176 1234567', '491761234567'],
    ['0049 176 1234567', '491761234567'],
    ['(0176) 123-45-67', '491761234567'],
    ['+49 (0) 176 1234567', '491761234567'],
    ['+43 664 1234567', '436641234567'],
    ['', ''],
  ])('%s → %s', (raw, expected) => {
    expect(normalizePhone(raw)).toBe(expected)
  })
})

describe('links', () => {
  it('builds WhatsApp and tel links in international format', () => {
    expect(waHref('0176 1234567')).toBe('https://wa.me/491761234567')
    expect(telHref('0176 1234567')).toBe('tel:+491761234567')
  })
})

describe('phoneMatches', () => {
  it('matches the same number typed differently', () => {
    expect(phoneMatches('+49 176 1234567', '0176/1234567')).toBe(true)
    expect(phoneMatches('0176123', '+49 176 1234567')).toBe(true)
    expect(phoneMatches('1234567', '0176 1234567')).toBe(true)
  })
  it('ignores queries with fewer than 3 digits and non-matching numbers', () => {
    expect(phoneMatches('17', '0176 1234567')).toBe(false)
    expect(phoneMatches('0151 999', '0176 1234567')).toBe(false)
  })
})
