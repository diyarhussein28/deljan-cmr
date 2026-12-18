import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { Button } from '../components/ui/Button'
import { Field, Input } from '../components/ui/Field'
import { Modal } from '../components/ui/Modal'
import { errorMessage } from '../lib/errors'
import { supabase } from '../lib/supabase'
import { FormError } from './AuthShell'
import { passwordProblem } from './SetupPage'

export function NewPasswordDialog({ open, onClose, title = 'Neues Passwort' }: { open: boolean; onClose: () => void; title?: string }) {
  const [password, setPassword] = useState('')
  const [repeat, setRepeat] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    const problem = passwordProblem(password)
    if (problem) return setError(`Passwort: ${problem}`)
    if (password !== repeat) return setError('Die Passwörter stimmen nicht überein.')
    setBusy(true)
    setError(null)
    const { error } = await supabase.auth.updateUser({ password })
    setBusy(false)
    if (error) return setError(errorMessage(error))
    toast.success('Passwort geändert')
    setPassword('')
    setRepeat('')
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose} title={title} size="sm">
      <form onSubmit={onSubmit} className="space-y-4">
        <Field label="Neues Passwort" hint="Mindestens 10 Zeichen, mit Buchstaben und Zahlen.">
          {(id, desc) => (
            <Input id={id} aria-describedby={desc} type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          )}
        </Field>
        <Field label="Wiederholen">
          {(id) => <Input id={id} type="password" autoComplete="new-password" value={repeat} onChange={(e) => setRepeat(e.target.value)} />}
        </Field>
        <FormError message={error} />
        <Button type="submit" variant="primary" className="w-full" loading={busy}>
          Passwort speichern
        </Button>
      </form>
    </Modal>
  )
}
