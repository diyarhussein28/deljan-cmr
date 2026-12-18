import { useState, type FormEvent } from 'react'
import { Button } from '../components/ui/Button'
import { Field, Input } from '../components/ui/Field'
import { errorMessage } from '../lib/errors'
import { supabase } from '../lib/supabase'
import { AuthShell, FormError } from './AuthShell'
import { useLock } from './lock'

export function LoginPage() {
  const [mode, setMode] = useState<'login' | 'reset'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)
  const { unlock } = useLock()

  async function onLogin(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    setBusy(false)
    if (error) setError(errorMessage(error))
    else unlock()
  }

  async function onReset(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${location.origin}/`,
    })
    setBusy(false)
    if (error) setError(errorMessage(error))
    else setSent(true)
  }

  if (mode === 'reset') {
    return (
      <AuthShell title="Passwort zurücksetzen" text="Wir schicken dir einen Link, mit dem du ein neues Passwort setzt.">
        {sent ? (
          <div className="space-y-4">
            <p className="rounded-xl bg-closed-bg px-3 py-2.5 text-sm text-closed">
              Falls die Adresse zum Konto gehört, ist die E-Mail unterwegs. Öffne den Link auf diesem Gerät.
            </p>
            <Button className="w-full" onClick={() => setMode('login')}>
              Zurück zur Anmeldung
            </Button>
          </div>
        ) : (
          <form onSubmit={onReset} className="space-y-4">
            <Field label="E-Mail" required>
              {(id) => (
                <Input id={id} type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
              )}
            </Field>
            <FormError message={error} />
            <Button type="submit" variant="primary" size="lg" className="w-full" loading={busy}>
              Link senden
            </Button>
            <button type="button" className="w-full text-sm text-muted hover:text-text" onClick={() => setMode('login')}>
              Zurück zur Anmeldung
            </button>
          </form>
        )}
      </AuthShell>
    )
  }

  return (
    <AuthShell title="Anmelden">
      <form onSubmit={onLogin} className="space-y-4">
        <Field label="E-Mail" required>
          {(id) => (
            <Input
              id={id}
              type="email"
              autoComplete="username"
              required
              autoFocus
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          )}
        </Field>
        <Field label="Passwort" required>
          {(id) => (
            <Input
              id={id}
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          )}
        </Field>
        <FormError message={error} />
        <Button type="submit" variant="primary" size="lg" className="w-full" loading={busy}>
          Anmelden
        </Button>
        <button
          type="button"
          className="w-full text-sm text-muted hover:text-text"
          onClick={() => {
            setError(null)
            setMode('reset')
          }}
        >
          Passwort vergessen?
        </button>
      </form>
    </AuthShell>
  )
}
