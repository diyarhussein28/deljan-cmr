// Public, browser-safe values. The publishable key only works together with row-level security.
export const SUPABASE_URL: string =
  import.meta.env.VITE_SUPABASE_URL || 'https://myputlavrajeiqffalqs.supabase.co'
export const SUPABASE_KEY: string =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_44m2nqc2AEwnVQtnPtcB5Q_K44Qsfto'
/** Web Push VAPID public key (raw P-256, base64url). */
export const VAPID_PUBLIC_KEY: string = import.meta.env.VITE_VAPID_PUBLIC_KEY || ''
export const APP_VERSION = '1.0.0'
