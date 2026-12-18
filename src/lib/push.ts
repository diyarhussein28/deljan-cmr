import { VAPID_PUBLIC_KEY } from '../config'
import { supabase } from './supabase'
import { fromB64url } from './webauthn'

export function pushSupported(): boolean {
  return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
}

export function pushPermission(): NotificationPermission | 'unsupported' {
  return 'Notification' in window ? Notification.permission : 'unsupported'
}

export const isIos = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
export const isStandalone = () =>
  window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true

async function registration(): Promise<ServiceWorkerRegistration> {
  const reg = await Promise.race([
    navigator.serviceWorker.ready,
    new Promise<never>((_, reject) => setTimeout(() => reject(new Error('Service Worker nicht aktiv. Lade die Seite neu.')), 8000)),
  ])
  return reg
}

export async function currentSubscription(): Promise<PushSubscription | null> {
  if (!pushSupported()) return null
  try {
    return await (await registration()).pushManager.getSubscription()
  } catch {
    return null
  }
}

async function vapidPublicKey(): Promise<string> {
  if (VAPID_PUBLIC_KEY) return VAPID_PUBLIC_KEY
  const { data, error } = await supabase.rpc('get_vapid_public_key')
  if (error) throw error
  if (!data) throw new Error('Push wird auf dem Server gerade eingerichtet. Bitte in 5 Minuten erneut versuchen.')
  return data as string
}

export async function enablePush(): Promise<void> {
  if (!pushSupported()) throw new Error('Dieser Browser unterstützt keine Push-Benachrichtigungen.')
  const key = await vapidPublicKey()
  const perm = await Notification.requestPermission()
  if (perm !== 'granted')
    throw new Error('Benachrichtigungen wurden nicht erlaubt. Du kannst sie in den Browser- bzw. iPhone-Einstellungen freigeben.')
  const reg = await registration()
  let sub = await reg.pushManager.getSubscription()
  const subscribe = () => reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: fromB64url(key) })
  if (!sub) {
    sub = await subscribe()
  } else {
    // An old subscription made with a different server key would never receive anything.
    const current = sub.options.applicationServerKey
    const same = current && new Uint8Array(current).join() === fromB64url(key).join()
    if (!same) {
      await sub.unsubscribe()
      sub = await subscribe()
    }
  }
  const json = sub.toJSON()
  const { error } = await supabase.from('push_subscriptions').upsert(
    {
      endpoint: sub.endpoint,
      p256dh: json.keys?.p256dh ?? '',
      auth: json.keys?.auth ?? '',
      user_agent: navigator.userAgent.slice(0, 300),
    },
    { onConflict: 'endpoint' },
  )
  if (error) throw error
}

export async function disablePush(): Promise<void> {
  const sub = await currentSubscription()
  if (!sub) return
  await supabase.from('push_subscriptions').delete().eq('endpoint', sub.endpoint)
  await sub.unsubscribe()
}

/** Asks the server to send a real push to all of this account's devices. */
export async function sendTestPush(): Promise<number> {
  const { data, error } = await supabase.functions.invoke('cron-jobs', { body: { task: 'test' } })
  if (error) throw error
  return (data as { sent?: number })?.sent ?? 0
}
