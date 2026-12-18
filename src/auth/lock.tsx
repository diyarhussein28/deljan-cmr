import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'

export interface LockSettings {
  /** Platform passkey id when biometric unlock is on for this device. */
  biometricId: string | null
  /** Lock after this many idle minutes (0 = never). */
  autoLockMinutes: number
}

const KEY = 'deljan.lock'
const DEFAULTS: LockSettings = { biometricId: null, autoLockMinutes: 0 }

function load(): LockSettings {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }
  } catch {
    return DEFAULTS
  }
}

interface LockState {
  locked: boolean
  settings: LockSettings
  setSettings: (s: LockSettings) => void
  lock: () => void
  unlock: () => void
}

const LockContext = createContext<LockState | null>(null)

export function LockProvider({ children }: { children: ReactNode }) {
  const [settings, setSettingsState] = useState<LockSettings>(load)
  // Opening the app with biometrics on always asks for it first.
  const [locked, setLocked] = useState(() => !!load().biometricId)
  const lastActive = useRef(Date.now())
  const hiddenAt = useRef<number | null>(null)

  const setSettings = useCallback((s: LockSettings) => {
    localStorage.setItem(KEY, JSON.stringify(s))
    setSettingsState(s)
  }, [])

  const lock = useCallback(() => setLocked(true), [])
  const unlock = useCallback(() => {
    lastActive.current = Date.now()
    setLocked(false)
  }, [])

  useEffect(() => {
    const minutes = settings.autoLockMinutes
    if (!minutes) return
    const limit = minutes * 60_000
    const touch = () => {
      lastActive.current = Date.now()
    }
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') hiddenAt.current = Date.now()
      else if (hiddenAt.current && Date.now() - hiddenAt.current > limit) setLocked(true)
    }
    const timer = window.setInterval(() => {
      if (Date.now() - lastActive.current > limit) setLocked(true)
    }, 15_000)
    window.addEventListener('pointerdown', touch, { passive: true })
    window.addEventListener('keydown', touch)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('pointerdown', touch)
      window.removeEventListener('keydown', touch)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [settings.autoLockMinutes])

  return (
    <LockContext.Provider value={{ locked, settings, setSettings, lock, unlock }}>{children}</LockContext.Provider>
  )
}

export function useLock(): LockState {
  const ctx = useContext(LockContext)
  if (!ctx) throw new Error('useLock outside LockProvider')
  return ctx
}
