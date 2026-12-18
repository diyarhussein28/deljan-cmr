import { Fingerprint } from 'lucide-react'
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { Button } from '../components/ui/Button'
import { Field, Input } from '../components/ui/Field'
import { errorMessage } from '../lib/errors'
import { supabase } from '../lib/supabase'
import { verifyBiometric } from '../lib/webauthn'
import { AuthShell, FormError } from './AuthShell'
import { useAuth } from './AuthProvider'
import { useLock } from './lock'

export function LockScreen() {
  const { user, signOut } = useAuth()
  const { settings, unlock } = useLock()
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const tried = useRef(false)

  const tryBiometric = useCallback(async () => {
    if (!settings.biometricId) return
    setError(null)
    if (await verifyBiometric(settings.biometricId)) unlock()
    else setError('Entsperren nicht möglich. Versuch es erneut oder nutze dein Passwort.')
  }, [settings.biometricId, unlock])

  useEffect(() => {
    if (tried.current) return
    tried.current = true
    void tryBiometric()
  }, [tryBiometric])

  async function onPassword(e: FormEvent) {
    e.preventDefault()
    if (!user?.email) return
    setBusy(true)
    setError(null)
    const { error } = await supabase.auth.signInWithPassword({ email: user.email, password })
    setBusy(false)
    if (error) setError(errorMessage(error))
    else unlock()
  }

  return (
    <AuthShell title="Gesperrt" text={user?.email}>
      <div className="space-y-5">
        {settings.biometricId && (
          <Button variant="primary" size="lg" className="w-full" icon={<Fingerprint className="size-5" />} onClick={() => void tryBiometric()}>
            Mit Face ID / Fingerabdruck entsperren
          </Button>
        )}
        <form onSubmit={onPassword} className="space-y-3">
          <Field label="Oder mit Passwort">
            {(id) => (
              <Input id={id} type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
            )}
          </Field>
          <FormError message={error} />
          <Button type="submit" className="w-full" loading={busy} disabled={!password}>
            Entsperren
          </Button>
        </form>
        <button type="button" className="w-full text-sm text-muted hover:text-text" onClick={() => void signOut()}>
          Abmelden
        </button>
      </div>
    </AuthShell>
  )
}
