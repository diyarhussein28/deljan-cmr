import { describe, expect, it } from 'vitest'
import { makeRow } from '../fixtures'
import { toCsv } from './csv'

describe('toCsv', () => {
  it('writes a BOM, semicolons, German decimals and quotes tricky fields', () => {
    const csv = toCsv([
      makeRow(
        { category: 'gas', status: 'abgeschlossen', premium_amount: 49.9, commission: 1200, notes: 'a;b "c"', closed_at: '2026-12-03T10:00:00Z' },
        { full_name: 'Müller GmbH', client_type: 'selbststaendig', phone: '0176 1' },
      ),
    ])
    const lines = csv.split('\r\n')
    expect(csv.startsWith('﻿')).toBe(true)
    expect(lines[0]).toBe(
      '﻿Kunde;Kundentyp;Telefon;E-Mail;Adresse;Sparte;Unterkategorie;Status;Anbieter;Vertragsnummer;Beitrag (€);Provision (€);Wiedervorlage;Angelegt am;Abgeschlossen am;Notizen',
    )
    expect(lines[1]).toBe(
      'Müller GmbH;Selbständig;0176 1;;;Gas;;Abgeschlossen;;;49,90;1200,00;;01.12.2026;03.12.2026;"a;b ""c"""',
    )
  })
})
