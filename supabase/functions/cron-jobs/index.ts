// Deljan CRM background jobs, called by pg_cron (with x-cron-secret) or by the app (test push, user JWT).
//   task=reminders  every 5 min: push due Wiedervorlagen to the owner's devices
//   task=backup     daily: JSON snapshot into the private "backups" bucket, keep 14
//   task=test       signed-in user: send a test notification to their devices
import { createClient } from 'npm:@supabase/supabase-js@2'
import { generateVapidKeys, sendWebPush, type VapidKeys } from './webpush.ts'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const admin = createClient(SUPABASE_URL, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false, autoRefreshToken: false },
})

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } })

const CATEGORY: Record<string, string> = {
  strom: 'Strom',
  gas: 'Gas',
  kfz: 'Kfz-Versicherung',
  krankenversicherung: 'Krankenversicherung',
  invest: 'Investment',
  haftpflicht_glas_sonstige: 'Haftpflicht / Glas / Sonstige',
}
const timeFmt = new Intl.DateTimeFormat('de-DE', { timeZone: 'Europe/Berlin', hour: '2-digit', minute: '2-digit' })
const dayFmt = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin' }) // YYYY-MM-DD

async function loadConfig(): Promise<{ cronSecret: string; vapid: VapidKeys }> {
  const { data, error } = await admin.rpc('cron_get_config')
  if (error) throw error
  let vapid = (data?.vapid ?? null) as VapidKeys | null
  if (!vapid) {
    const fresh = await generateVapidKeys(SUPABASE_URL)
    const { error: setErr } = await admin.rpc('cron_set_vapid', { keys: fresh })
    if (setErr) throw setErr
    const again = await admin.rpc('cron_get_config')
    if (again.error) throw again.error
    vapid = again.data.vapid as VapidKeys
  }
  return { cronSecret: data.cron_secret as string, vapid }
}

interface Payload {
  title: string
  body: string
  url: string
  tag: string
}

async function pushToUser(userId: string, payload: Payload, vapid: VapidKeys): Promise<number> {
  const { data: subs, error } = await admin.from('push_subscriptions').select('id, endpoint, p256dh, auth').eq('user_id', userId)
  if (error) throw error
  let sent = 0
  for (const s of subs ?? []) {
    try {
      const res = await sendWebPush(s, JSON.stringify(payload), vapid)
      if (res.status === 404 || res.status === 410) {
        await admin.from('push_subscriptions').delete().eq('id', s.id)
      } else if (res.ok) {
        sent += 1
      } else {
        console.error('push rejected', res.status, (await res.text()).slice(0, 300))
      }
    } catch (e) {
      console.error('push error', e)
    }
  }
  return sent
}

async function reminders(vapid: VapidKeys) {
  const now = new Date()
  const { data, error } = await admin
    .from('contracts')
    .select('id, user_id, category, provider_name, notes, follow_up_at, clients(full_name)')
    .eq('status', 'offen')
    .eq('follow_up_done', false)
    .is('follow_up_notified_at', null)
    .lte('follow_up_at', now.toISOString())
    .order('follow_up_at')
    .limit(100)
  if (error) throw error

  const tooOld = now.getTime() - 2 * 86_400_000 // do not spam reminders that are days old
  let sent = 0
  for (const c of data ?? []) {
    if (new Date(c.follow_up_at).getTime() >= tooOld) {
      const client = Array.isArray(c.clients) ? c.clients[0] : c.clients
      const name = (client as { full_name?: string } | null)?.full_name ?? 'Kunde'
      const line = [CATEGORY[c.category], c.provider_name, `${timeFmt.format(new Date(c.follow_up_at))} Uhr`]
        .filter(Boolean)
        .join(' – ')
      sent += await pushToUser(
        c.user_id,
        {
          title: `Wiedervorlage: ${name}`,
          body: c.notes ? `${line}\n${String(c.notes).slice(0, 140)}` : line,
          url: `/vertraege/${c.id}`,
          tag: `fu-${c.id}`,
        },
        vapid,
      )
    }
    await admin.from('contracts').update({ follow_up_notified_at: now.toISOString() }).eq('id', c.id)
  }
  return { due: data?.length ?? 0, sent }
}

async function fetchAll(table: string, userId: string) {
  const out: unknown[] = []
  for (let from = 0; ; from += 1000) {
    const { data, error } = await admin.from(table).select('*').eq('user_id', userId).order('created_at').order('id').range(from, from + 999)
    if (error) throw error
    out.push(...(data ?? []))
    if (!data || data.length < 1000) return out
  }
}

async function backup() {
  const { data, error } = await admin.auth.admin.listUsers({ page: 1, perPage: 50 })
  if (error) throw error
  const day = dayFmt.format(new Date())
  const results: Record<string, number> = {}
  for (const u of data.users) {
    const [clients, contracts, documents] = await Promise.all([
      fetchAll('clients', u.id),
      fetchAll('contracts', u.id),
      fetchAll('documents', u.id),
    ])
    const body = JSON.stringify({ app: 'deljan-crm', version: 1, created_at: new Date().toISOString(), clients, contracts, documents })
    const { error: upErr } = await admin.storage
      .from('backups')
      .upload(`${u.id}/${day}.json`, new Blob([body], { type: 'application/json' }), { upsert: true, contentType: 'application/json' })
    if (upErr) throw upErr
    const { data: files } = await admin.storage.from('backups').list(u.id, { limit: 100, sortBy: { column: 'name', order: 'desc' } })
    const old = (files ?? []).filter((f) => f.name.endsWith('.json')).slice(14).map((f) => `${u.id}/${f.name}`)
    if (old.length) await admin.storage.from('backups').remove(old)
    results[u.id] = contracts.length
  }
  return { day, users: Object.keys(results).length }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405)
  try {
    const { task } = (await req.json().catch(() => ({}))) as { task?: string }
    const cfg = await loadConfig()

    if (task === 'test') {
      const jwt = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '')
      const { data, error } = await admin.auth.getUser(jwt)
      if (error || !data.user) return json({ error: 'unauthorized' }, 401)
      const sent = await pushToUser(
        data.user.id,
        { title: 'Deljan CRM', body: 'Test: Benachrichtigungen funktionieren.', url: '/einstellungen', tag: 'test' },
        cfg.vapid,
      )
      return json({ sent })
    }

    if (req.headers.get('x-cron-secret') !== cfg.cronSecret) return json({ error: 'unauthorized' }, 401)
    if (task === 'reminders') return json(await reminders(cfg.vapid))
    if (task === 'backup') return json(await backup())
    if (task === 'init') return json({ ok: true, vapid: cfg.vapid.publicKey })
    return json({ error: 'unknown_task' }, 400)
  } catch (e) {
    console.error(e)
    const message = e && typeof e === 'object' && 'message' in e ? String((e as { message: unknown }).message) : String(e)
    return json({ error: message }, 500)
  }
})
