const DEFAULT_COUNTRY = '49'

/** Digits-only international form without "+", e.g. "0176 1234567" → "491761234567". */
export function normalizePhone(raw: string): string {
  const s = raw.trim().replace(/\(0\)/g, '')
  const digits = s.replace(/\D/g, '')
  if (!digits) return ''
  if (s.startsWith('+')) return digits
  if (digits.startsWith('00')) return digits.slice(2)
  if (digits.startsWith('0')) return DEFAULT_COUNTRY + digits.slice(1)
  return digits
}

export function telHref(raw: string): string {
  const n = normalizePhone(raw)
  return n ? `tel:+${n}` : `tel:${raw}`
}

export function waHref(raw: string): string {
  return `https://wa.me/${normalizePhone(raw)}`
}

/** True when the digits typed in a search box belong to this phone number. */
export function phoneMatches(query: string, phone: string): boolean {
  const qDigits = query.replace(/\D/g, '')
  if (qDigits.length < 3) return false
  const target = normalizePhone(phone)
  return target.includes(normalizePhone(query)) || phone.replace(/\D/g, '').includes(qDigits)
}
