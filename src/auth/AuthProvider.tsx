import type { Session, User } from '@supabase/supabase-js'
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { queryClient } from '../data/queryClient'
import { supabase } from '../lib/supabase'

type Aal = 'aal1' | 'aal2' | null

interface AuthState {
  session: Session | null
  user: User | null
  loading: boolean
  aal: { current: Aal; next: Aal }
  /** True after the user opened a password-reset link. */
  recovery: boolean
  setRecovery: (v: boolean) => void
  refreshAal: () => Promise<void>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)
  const [aal, setAal] = useState<{ current: Aal; next: Aal }>({ current: null, next: null })
  const [recovery, setRecovery] = useState(false)

  const refreshAal = useCallback(async () => {
    const { data } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel()
    setAal({ current: (data?.currentLevel as Aal) ?? 'aal1', next: (data?.nextLevel as Aal) ?? 'aal1' })
  }, [])

  useEffect(() => {
    let active = true
    supabase.auth.getSession().then(async ({ data }) => {
      if (!active) return
      setSession(data.session)
      if (data.session) await refreshAal()
      setLoading(false)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s)
      if (event === 'PASSWORD_RECOVERY') setRecovery(true)
      if (event === 'SIGNED_OUT') queryClient.clear()
      // Never await Supabase calls inside this callback (it can deadlock the client).
      setTimeout(() => {
        if (s) void refreshAal()
        else setAal({ current: null, next: null })
      }, 0)
    })
    return () => {
      active = false
      sub.subscription.unsubscribe()
    }
  }, [refreshAal])

  const signOut = useCallback(async () => {
    await supabase.auth.signOut()
  }, [])

  return (
    <AuthContext.Provider
      value={{ session, user: session?.user ?? null, loading, aal, recovery, setRecovery, refreshAal, signOut }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth outside AuthProvider')
  return ctx
}

/** The signed-in user's id (only used inside the authenticated app). */
export function useUserId(): string {
  const { user } = useAuth()
  if (!user) throw new Error('No user')
  return user.id
}
