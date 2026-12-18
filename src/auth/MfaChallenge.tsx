import { useState, type FormEvent } from 'react'
import { Button } from '../components/ui/Button'
import { Field, Input } from '../components/ui/Field'
import { errorMessage } from '../lib/errors'
import { supabase } from '../lib/supabase'
import { AuthShell, FormError } from './AuthShell'
import { useAuth } from './AuthProvider'

export function MfaChallenge() {
  const { refreshAal, signOut } = useAuth()
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const { data, error } = await supabase.auth.mfa.listFactors()
      if (error) throw error
      const factor = data.totp.find((f) => f.status === 'verified')
      if (!factor) throw new Error('Kein Authenticator eingerichtet.')
      const { error: vErr } = await supabase.auth.mfa.challengeAndVerify({ factorId: factor.id, code: code.trim() })
      if (vErr) throw vErr
      await refreshAal()
    } catch (err) {
      setError(errorMessage(err))
      setCode('')
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthShell title="Bestätigungscode" text="Gib den 6-stelligen Code aus deiner Authenticator-App ein.">
      <form onSubmit={onSubmit} className="space-y-4">
        <Field label="Code" required>
          {(id) => (
            <Input
              id={id}
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]{6}"
              maxLength={6}
              required
              autoFocus
              className="text-center text-2xl tracking-[0.4em] tabular"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
            />
          )}
        </Field>
        <FormError message={error} />
        <Button type="submit" variant="primary" size="lg" className="w-full" loading={busy} disabled={code.length !== 6}>
          Bestätigen
        </Button>
        <button type="button" className="w-full text-sm text-muted hover:text-text" onClick={() => void signOut()}>
          Abmelden
        </button>
      </form>
    </AuthShell>
  )
}
