import { describe, expect, it } from 'vitest'
import { buildIcs } from './ics'

describe('buildIcs', () => {
  it('creates a VEVENT with a 15-minute alarm, UTC times and CRLF lines', () => {
    const ics = buildIcs({
      uid: 'abc',
      title: 'Rückruf: Müller; Strom',
      description: 'Zeile 1\nZeile 2',
      start: new Date('2026-12-19T09:30:00Z'),
      durationMin: 15,
      now: new Date('2026-12-18T10:00:00Z'),
    })
    expect(ics).toContain('BEGIN:VCALENDAR\r\n')
    expect(ics).toContain('UID:abc@deljan-crm\r\n')
    expect(ics).toContain('DTSTART:20261219T093000Z\r\n')
    expect(ics).toContain('DTEND:20261219T094500Z\r\n')
    expect(ics).toContain('SUMMARY:Rückruf: Müller\; Strom\r\n')
    expect(ics).toContain('DESCRIPTION:Zeile 1\\nZeile 2\r\n')
    expect(ics).toContain('TRIGGER:-PT15M\r\n')
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true)
  })
})
