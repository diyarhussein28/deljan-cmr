import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Bell,
  DatabaseBackup,
  Download,
  Fingerprint,
  KeyRound,
  Lock,
  LogOut,
  Monitor,
  Moon,
  ShieldCheck,
  Smartphone,
  Sun,
  Upload,
} from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { toast } from 'sonner'
import { useAuth } from '../auth/AuthProvider'
import { useLock } from '../auth/lock'
import { NewPasswordDialog } from '../auth/NewPasswordDialog'
import { APP_VERSION } from '../config'
import { ExportMenu } from '../components/ExportMenu'
import { PageHeader } from '../components/PageHeader'
import { Button } from '../components/ui/Button'
import { useConfirm } from '../components/ui/confirm'
import { Field, Input, Segmented, Select } from '../components/ui/Field'
import { Spinner } from '../components/ui/Spinner'
import { signedUrl } from '../data/api'
import { CLIENTS_KEY, CONTRACTS_KEY, useCrmData } from '../data/store'
import { buildBackup, listServerBackups, parseBackup, restoreBackup } from '../lib/backup'
import { downloadText, fileStamp } from '../lib/download'
import { errorMessage } from '../lib/errors'
import { formatDateTime } from '../lib/format'
import { currentSubscription, disablePush, enablePush, isIos, isStandalone, pushPermission, pushSupported, sendTestPush } from '../lib/push'
import { supabase } from '../lib/supabase'
import { getThemePref, setThemePref, type ThemePref } from '../lib/theme'
import { isBiometricAvailable, registerBiometric } from '../lib/webauthn'

export function SettingsPage() {
  const { user, signOut } = useAuth()
  const { rows } = useCrmData()

  useEffect(() => {
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView()
  }, [])

  return (
    <>
      <PageHeader title="Einstellungen" subtitle={user?.email} />
      <div className="grid max-w-3xl gap-6">
        <AccountCard />
        <TwoFactorCard />
        <DeviceLockCard />
        <NotificationsCard />
        <InstallCard />
        <AppearanceCard />
        <Card id="daten" icon={<DatabaseBackup className="size-5" />} title="Daten, Export & Backup">
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-3">
              <ExportMenu rows={rows} name="Alle Verträge" printQuery="" />
              <span className="text-sm text-muted">Alle {rows.length} Verträge mit Kundendaten.</span>
            </div>
            <BackupSection />
          </div>
        </Card>
        <Card icon={<LogOut className="size-5" />} title="Sitzung">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted">
              Version {APP_VERSION}. Daten liegen bei Supabase in Frankfurt (EU), verschlüsselt gespeichert und übertragen.
            </p>
            <Button variant="danger" icon={<LogOut className="size-4" />} onClick={() => void signOut()}>
              Abmelden
            </Button>
          </div>
        </Card>
      </div>
    </>
  )
}

function Card({ id, icon, title, children }: { id?: string; icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-20 rounded-2xl border border-line bg-surface p-5">
      <h2 className="mb-4 flex items-center gap-2.5 text-[17px] font-semibold">
        <span className="text-muted">{icon}</span>
        {title}
      </h2>
      {children}
    </section>
  )
}

function AccountCard() {
  const { user } = useAuth()
  const [open, setOpen] = useState(false)
  return (
    <Card icon={<KeyRound className="size-5" />} title="Konto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-sm">
          <div className="text-muted">Angemeldet als</div>
          <div className="font-medium">{user?.email}</div>
        </div>
        <Button onClick={() => setOpen(true)}>Passwort ändern</Button>
      </div>
      <NewPasswordDialog open={open} onClose={() => setOpen(false)} title="Passwort ändern" />
    </Card>
  )
}

// ------------------------------------------------------------------------ 2FA

function TwoFactorCard() {
  const { refreshAal } = useAuth()
  const confirm = useConfirm()
  const factors = useQuery({
    queryKey: ['mfa-factors'],
    queryFn: async () => {
      const { data, error } = await supabase.auth.mfa.listFactors()
      if (error) throw error
      return data.all
    },
  })
  const [enroll, setEnroll] = useState<{ id: string; qr: string; secret: string } | null>(null)
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)

  const verified = factors.data?.find((f) => f.factor_type === 'totp' && f.status === 'verified')

  async function start() {
    setBusy(true)
    try {
      // Remove half-finished attempts first, otherwise enrolling again fails.
      for (const f of factors.data ?? []) if (f.status !== 'verified') await supabase.auth.mfa.unenroll({ factorId: f.id })
      const { data, error } = await supabase.auth.mfa.enroll({ factorType: 'totp', friendlyName: `Authenticator ${fileStamp()}` })
      if (error) throw error
      setEnroll({ id: data.id, qr: data.totp.qr_code, secret: data.totp.secret })
    } catch (e) {
      toast.error(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  async function verify(e: FormEvent) {
    e.preventDefault()
    if (!enroll) return
    setBusy(true)
    try {
      const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: enroll.id, code: code.trim() })
      if (error) throw error
      await refreshAal()
      await factors.refetch()
      setEnroll(null)
      setCode('')
      toast.success('2FA ist aktiv. Ab jetzt fragt die App bei jeder Anmeldung nach dem Code.')
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  async function disable() {
    if (!verified) return
    const ok = await confirm({
      title: '2FA ausschalten?',
      text: 'Dann reicht wieder nur das Passwort zum Anmelden. Das ist deutlich weniger sicher.',
      confirmLabel: '2FA ausschalten',
      danger: true,
    })
    if (!ok) return
    const { error } = await supabase.auth.mfa.unenroll({ factorId: verified.id })
    if (error) return toast.error(errorMessage(error))
    await supabase.auth.refreshSession()
    await refreshAal()
    await factors.refetch()
    toast.success('2FA ausgeschaltet')
  }

  return (
    <Card id="2fa" icon={<ShieldCheck className="size-5" />} title="Zwei-Faktor-Anmeldung (2FA)">
      {factors.isPending ? (
        <Spinner className="size-5 text-muted" />
      ) : verified ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm">
            <span className="font-semibold text-closed">Aktiv.</span> Beim Anmelden wird zusätzlich ein Code aus deiner
            Authenticator-App abgefragt.
          </p>
          <Button variant="danger" onClick={() => void disable()}>
            Ausschalten
          </Button>
        </div>
      ) : enroll ? (
        <form onSubmit={verify} className="grid gap-5 sm:grid-cols-[180px_1fr]">
          <img src={enroll.qr} alt="QR-Code für die Authenticator-App" className="size-44 rounded-xl bg-white p-2" />
          <div className="space-y-3 text-sm">
            <ol className="list-decimal space-y-1 pl-5">
              <li>Öffne Google Authenticator, Microsoft Authenticator oder 1Password.</li>
              <li>Scanne den QR-Code (oder gib den Schlüssel unten ein).</li>
              <li>Trage den 6-stelligen Code ein.</li>
            </ol>
            <p className="break-all rounded-lg bg-surface-2 px-2 py-1.5 font-mono text-[12px]">{enroll.secret}</p>
            <div className="flex gap-2">
              <Input
                aria-label="Code"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                placeholder="123456"
                className="w-36 text-center tracking-[0.3em] tabular"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
              />
              <Button type="submit" variant="primary" loading={busy} disabled={code.length !== 6}>
                Aktivieren
              </Button>
              <Button onClick={() => setEnroll(null)}>Abbrechen</Button>
            </div>
          </div>
        </form>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted">
            Schützt deine Kundendaten, selbst wenn jemand dein Passwort kennt. Empfohlen für DSGVO-sensible Daten.
          </p>
          <Button variant="primary" loading={busy} onClick={() => void start()}>
            2FA einrichten
          </Button>
        </div>
      )}
    </Card>
  )
}

// --------------------------------------------------------------- device lock

function DeviceLockCard() {
  const { user } = useAuth()
  const { settings, setSettings, lock } = useLock()
  const [available, setAvailable] = useState<boolean | null>(null)
  useEffect(() => {
    void isBiometricAvailable().then(setAvailable)
  }, [])

  async function toggleBiometric() {
    if (settings.biometricId) {
      setSettings({ ...settings, biometricId: null })
      toast('Biometrische Sperre ausgeschaltet')
      return
    }
    try {
      const id = await registerBiometric(user?.email ?? 'Deljan CRM')
      setSettings({ ...settings, biometricId: id, autoLockMinutes: settings.autoLockMinutes || 5 })
      toast.success('Ab jetzt öffnet sich die App auf diesem Gerät nur mit Face ID / Fingerabdruck.')
    } catch (e) {
      toast.error(e instanceof Error && e.name === 'NotAllowedError' ? 'Abgebrochen.' : errorMessage(e))
    }
  }

  return (
    <Card icon={<Lock className="size-5" />} title="App-Sperre auf diesem Gerät">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm">
            <div className="flex items-center gap-2 font-medium">
              <Fingerprint className="size-4" /> Face ID / Fingerabdruck
            </div>
            <div className="text-muted">
              {available === false
                ? 'Auf diesem Gerät nicht verfügbar.'
                : settings.biometricId
                  ? 'Aktiv – beim Öffnen und nach der Sperrzeit wird entsperrt.'
                  : 'Beim Öffnen der App biometrisch entsperren.'}
            </div>
          </div>
          <Button variant={settings.biometricId ? 'danger' : 'primary'} disabled={!available} onClick={() => void toggleBiometric()}>
            {settings.biometricId ? 'Ausschalten' : 'Einschalten'}
          </Button>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <Field label="Automatisch sperren nach" className="w-56">
            {(id) => (
              <Select
                id={id}
                value={settings.autoLockMinutes}
                onChange={(e) => setSettings({ ...settings, autoLockMinutes: Number(e.target.value) })}
              >
                <option value={0}>Nie</option>
                <option value={1}>1 Minute</option>
                <option value={5}>5 Minuten</option>
                <option value={15}>15 Minuten</option>
                <option value={30}>30 Minuten</option>
                <option value={60}>1 Stunde</option>
              </Select>
            )}
          </Field>
          <Button icon={<Lock className="size-4" />} onClick={lock}>
            Jetzt sperren
          </Button>
        </div>
      </div>
    </Card>
  )
}

// ------------------------------------------------------------- notifications

function NotificationsCard() {
  const [subscribed, setSubscribed] = useState<boolean | null>(null)
  const [busy, setBusy] = useState(false)
  const supported = pushSupported()
  const iosNeedsInstall = isIos() && !isStandalone()

  useEffect(() => {
    void currentSubscription().then((s) => setSubscribed(!!s))
  }, [])

  async function toggle() {
    setBusy(true)
    try {
      if (subscribed) {
        await disablePush()
        setSubscribed(false)
        toast('Benachrichtigungen auf diesem Gerät ausgeschaltet')
      } else {
        await enablePush()
        setSubscribed(true)
        toast.success('Benachrichtigungen aktiv. Du wirst zur Wiedervorlage-Zeit erinnert.')
      }
    } catch (e) {
      toast.error(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  async function test() {
    setBusy(true)
    try {
      const sent = await sendTestPush()
      toast.success(sent ? `Test gesendet an ${sent} ${sent === 1 ? 'Gerät' : 'Geräte'}.` : 'Kein Gerät angemeldet.')
    } catch (e) {
      toast.error(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card id="benachrichtigungen" icon={<Bell className="size-5" />} title="Benachrichtigungen">
      {iosNeedsInstall ? (
        <p className="rounded-xl bg-warn-bg px-3 py-2.5 text-sm text-warn">
          Auf dem iPhone funktionieren Erinnerungen nur in der installierten App: Teilen-Symbol → „Zum Home-Bildschirm“, die
          App dann vom Home-Bildschirm öffnen und hier einschalten.
        </p>
      ) : !supported ? (
        <p className="text-sm text-muted">Dieser Browser unterstützt keine Push-Benachrichtigungen.</p>
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted">
              {subscribed
                ? 'Aktiv auf diesem Gerät. Erinnerungen kommen auch, wenn die App geschlossen ist (Prüfung alle 5 Minuten).'
                : pushPermission() === 'denied'
                  ? 'Im Browser blockiert. Erlaube Benachrichtigungen für diese Seite in den Browser-Einstellungen.'
                  : 'Erinnert dich zur Wiedervorlage-Zeit – auch wenn die App geschlossen ist.'}
            </p>
            <div className="flex gap-2">
              {subscribed && (
                <Button onClick={() => void test()} disabled={busy}>
                  Test senden
                </Button>
              )}
              <Button variant={subscribed ? 'danger' : 'primary'} loading={busy || subscribed === null} onClick={() => void toggle()}>
                {subscribed ? 'Ausschalten' : 'Einschalten'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </Card>
  )
}

// ------------------------------------------------------------------- install

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
}

function InstallCard() {
  const [prompt, setPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault()
      setPrompt(e as BeforeInstallPromptEvent)
    }
    window.addEventListener('beforeinstallprompt', onPrompt)
    return () => window.removeEventListener('beforeinstallprompt', onPrompt)
  }, [])

  if (isStandalone()) return null
  return (
    <Card icon={<Smartphone className="size-5" />} title="Als App installieren">
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted">
        {isIos() ? (
          <p>iPhone/iPad: in Safari auf das Teilen-Symbol tippen → „Zum Home-Bildschirm“.</p>
        ) : prompt ? (
          <>
            <p>Mit eigenem Symbol auf dem Startbildschirm, ohne Browserleiste.</p>
            <Button variant="primary" onClick={() => void prompt.prompt().then(() => setPrompt(null))}>
              Installieren
            </Button>
          </>
        ) : (
          <p>Android/Chrome: Menü ⋮ → „App installieren“ bzw. „Zum Startbildschirm hinzufügen“.</p>
        )}
      </div>
    </Card>
  )
}

function AppearanceCard() {
  const [pref, setPref] = useState<ThemePref>(getThemePref)
  return (
    <Card icon={<Sun className="size-5" />} title="Darstellung">
      <Segmented<ThemePref>
        name="Farbschema"
        className="max-w-md"
        value={pref}
        onChange={(v) => {
          setPref(v)
          setThemePref(v)
        }}
        options={[
          { value: 'system', label: <span className="inline-flex items-center gap-1.5"><Monitor className="size-4" />System</span> },
          { value: 'light', label: <span className="inline-flex items-center gap-1.5"><Sun className="size-4" />Hell</span> },
          { value: 'dark', label: <span className="inline-flex items-center gap-1.5"><Moon className="size-4" />Dunkel</span> },
        ]}
      />
    </Card>
  )
}

// -------------------------------------------------------------------- backup

function BackupSection() {
  const { user } = useAuth()
  const qc = useQueryClient()
  const confirm = useConfirm()
  const fileRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState<'download' | 'restore' | null>(null)
  const server = useQuery({
    queryKey: ['server-backups'],
    queryFn: () => listServerBackups(user!.id),
    enabled: !!user,
  })

  async function download() {
    setBusy('download')
    try {
      const b = await buildBackup()
      downloadText(JSON.stringify(b, null, 1), `deljan-crm-backup_${fileStamp()}.json`, 'application/json')
      toast.success(`Backup mit ${b.clients.length} Kunden und ${b.contracts.length} Verträgen gespeichert`)
    } catch (e) {
      toast.error(errorMessage(e))
    } finally {
      setBusy(null)
    }
  }

  async function restore(file: File | undefined) {
    if (!file || !user) return
    try {
      const b = parseBackup(await file.text())
      const ok = await confirm({
        title: 'Backup wiederherstellen?',
        text: `Backup vom ${formatDateTime(b.created_at)}: ${b.clients.length} Kunden, ${b.contracts.length} Verträge. Gleiche Einträge werden mit dem Stand aus dem Backup überschrieben, neuere Einträge bleiben erhalten.`,
        confirmLabel: 'Wiederherstellen',
      })
      if (!ok) return
      setBusy('restore')
      const res = await restoreBackup(b, user.id)
      await Promise.all([qc.invalidateQueries({ queryKey: CLIENTS_KEY }), qc.invalidateQueries({ queryKey: CONTRACTS_KEY })])
      toast.success(`Wiederhergestellt: ${res.clients} Kunden, ${res.contracts} Verträge`)
    } catch (e) {
      toast.error(errorMessage(e))
    } finally {
      setBusy(null)
    }
  }

  async function openServerBackup(name: string) {
    try {
      window.location.href = await signedUrl('backups', `${user!.id}/${name}`, name)
    } catch (e) {
      toast.error(errorMessage(e))
    }
  }

  return (
    <div className="space-y-4 border-t border-line pt-5">
      <div className="flex flex-wrap gap-2">
        <Button icon={<Download className="size-4" />} loading={busy === 'download'} onClick={() => void download()}>
          Backup herunterladen
        </Button>
        <Button icon={<Upload className="size-4" />} loading={busy === 'restore'} onClick={() => fileRef.current?.click()}>
          Backup wiederherstellen
        </Button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(e) => {
            void restore(e.target.files?.[0])
            e.target.value = ''
          }}
        />
      </div>
      <div>
        <div className="mb-2 text-sm font-medium">Automatische Backups (täglich, 14 Tage)</div>
        {server.isPending ? (
          <Spinner className="size-4 text-muted" />
        ) : !server.data?.length ? (
          <p className="text-sm text-muted">Noch keins – das erste entsteht heute Nacht automatisch.</p>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {server.data.map((f) => (
              <li key={f.name}>
                <Button size="sm" variant="ghost" icon={<Download className="size-3.5" />} onClick={() => void openServerBackup(f.name)}>
                  {f.name.replace('.json', '')}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <p className="text-[13px] text-muted">
        Backups enthalten alle Kunden- und Vertragsdaten. Hochgeladene Dokumente bleiben separat im geschützten Speicher.
      </p>
    </div>
  )
}
