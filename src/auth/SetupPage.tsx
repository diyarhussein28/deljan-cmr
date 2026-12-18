import { useState, type FormEvent } from 'react'
import { Button } from '../components/ui/Button'
import { Field, Input } from '../components/ui/Field'
import { errorMessage } from '../lib/errors'
import { supabase } from '../lib/supabase'
import { AuthShell, FormError } from './AuthShell'
import { useLock } from './lock'

export function passwordProblem(pw: string): string | null {
  if (pw.length < 10) return 'Mindestens 10 Zeichen.'
  if (!/[a-zA-ZäöüÄÖÜß]/.test(pw) || !/\d/.test(pw)) return 'Mindestens ein Buchstabe und eine Zahl.'
  return null
}

export function SetupPage({ onHaveAccount }: { onHaveAccount: () => void }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [repeat, setRepeat] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [checkMail, setCheckMail] = useState(false)
  const { unlock } = useLock()

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    const problem = passwordProblem(password)
    if (problem) return setError(`Passwort: ${problem}`)
    if (password !== repeat) return setError('Die Passwörter stimmen nicht überein.')
    setBusy(true)
    setError(null)
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { emailRedirectTo: `${location.origin}/` },
    })
    setBusy(false)
    if (error) return setError(errorMessage(error))
    if (!data.session) setCheckMail(true)
    else unlock()
  }

  if (checkMail) {
    return (
      <AuthShell title="E-Mail bestätigen">
        <div className="space-y-4 text-sm">
          <p>
            Wir haben eine Bestätigung an <strong>{email}</strong> geschickt. Öffne den Link darin – danach bist du
            angemeldet.
          </p>
          <p className="text-muted">Keine E-Mail? Schau im Spam-Ordner nach.</p>
          <Button className="w-full" onClick={onHaveAccount}>
            Zur Anmeldung
          </Button>
        </div>
      </AuthShell>
    )
  }

  return (
    <AuthShell
      title="Konto einrichten"
      text="Diese App hat genau ein Konto – deins. Danach kann sich niemand sonst registrieren."
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <Field label="E-Mail" required>
          {(id) => (
            <Input id={id} type="email" autoComplete="email" required autoFocus value={email} onChange={(e) => setEmail(e.target.value)} />
          )}
        </Field>
        <Field label="Passwort" required hint="Mindestens 10 Zeichen, mit Buchstaben und Zahlen.">
          {(id, desc) => (
            <Input
              id={id}
              aria-describedby={desc}
              type="password"
              autoComplete="new-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          )}
        </Field>
        <Field label="Passwort wiederholen" required>
          {(id) => (
            <Input id={id} type="password" autoComplete="new-password" required value={repeat} onChange={(e) => setRepeat(e.target.value)} />
          )}
        </Field>
        <FormError message={error} />
        <Button type="submit" variant="primary" size="lg" className="w-full" loading={busy}>
          Konto anlegen
        </Button>
        <button type="button" className="w-full text-sm text-muted hover:text-text" onClick={onHaveAccount}>
          Ich habe schon ein Konto
        </button>
      </form>
    </AuthShell>
  )
}
