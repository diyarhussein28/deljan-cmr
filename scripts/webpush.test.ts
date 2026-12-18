import { createECDH, randomBytes } from 'node:crypto'
import * as ece from 'http_ece'
import { describe, expect, it } from 'vitest'
import {
  b64urlDecode,
  b64urlEncode,
  encryptPayload,
  generateVapidKeys,
  vapidAuthorization,
} from '../supabase/functions/cron-jobs/webpush'

describe('web push encryption (RFC 8291)', () => {
  it('produces a body that an independent aes128gcm implementation decrypts', async () => {
    const ua = createECDH('prime256v1')
    ua.generateKeys()
    const authSecret = new Uint8Array(randomBytes(16))
    const uaPublic = new Uint8Array(ua.getPublicKey())
    const message = JSON.stringify({ title: 'Wiedervorlage: Müller', body: 'Strom – 14:30' })

    const body = await encryptPayload(new TextEncoder().encode(message), uaPublic, authSecret)
    const plain = ece.decrypt(Buffer.from(body), { version: 'aes128gcm', privateKey: ua, authSecret: Buffer.from(authSecret) })
    expect(plain.toString('utf8')).toBe(message)
  })
})

describe('VAPID', () => {
  it('signs an ES256 JWT for the push service origin that verifies with the public key', async () => {
    const vapid = await generateVapidKeys('mailto:test@example.com')
    expect(b64urlDecode(vapid.publicKey)).toHaveLength(65)

    const header = await vapidAuthorization('https://fcm.googleapis.com/fcm/send/abc', vapid, Date.UTC(2026, 11, 18))
    const m = /^vapid t=([^.]+)\.([^.]+)\.([^,]+), k=(.+)$/.exec(header)
    expect(m).not.toBeNull()
    const [, h, c, s, k] = m!
    expect(k).toBe(vapid.publicKey)
    const claims = JSON.parse(new TextDecoder().decode(b64urlDecode(c)))
    expect(claims.aud).toBe('https://fcm.googleapis.com')
    expect(claims.sub).toBe('mailto:test@example.com')

    const pub = await crypto.subtle.importKey('raw', b64urlDecode(k), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify'])
    const ok = await crypto.subtle.verify(
      { name: 'ECDSA', hash: 'SHA-256' },
      pub,
      b64urlDecode(s),
      new TextEncoder().encode(`${h}.${c}`),
    )
    expect(ok).toBe(true)
    expect(b64urlEncode(b64urlDecode('AQID_-8'))).toBe('AQID_-8')
  })
})
