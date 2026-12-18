import { useQuery } from '@tanstack/react-query'
import { useState, type ReactNode } from 'react'
import { FullScreenSpinner } from '../components/ui/Spinner'
import { supabase } from '../lib/supabase'
import { useAuth } from './AuthProvider'
import { LockScreen } from './LockScreen'
import { LoginPage } from './LoginPage'
import { MfaChallenge } from './MfaChallenge'
import { NewPasswordDialog } from './NewPasswordDialog'
import { SetupPage } from './SetupPage'
import { useLock } from './lock'

export function AuthGate({ children }: { children: ReactNode }) {
  const { session, loading, aal, recovery, setRecovery } = useAuth()
  const { locked } = useLock()
  const [forceLogin, setForceLogin] = useState(false)

  const owner = useQuery({
    queryKey: ['app_has_owner'],
    enabled: !loading && !session,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('app_has_owner')
      if (error) throw error
      return data as boolean
    },
    retry: 1,
  })

  if (loading) return <FullScreenSpinner />

  if (!session) {
    if (owner.isPending) return <FullScreenSpinner />
    if (owner.data === false && !forceLogin) return <SetupPage onHaveAccount={() => setForceLogin(true)} />
    return <LoginPage />
  }

  if (aal.current === null) return <FullScreenSpinner />
  if (aal.next === 'aal2' && aal.current !== 'aal2') return <MfaChallenge />
  if (locked) return <LockScreen />

  return (
    <>
      {children}
      <NewPasswordDialog open={recovery} onClose={() => setRecovery(false)} title="Neues Passwort setzen" />
    </>
  )
}
