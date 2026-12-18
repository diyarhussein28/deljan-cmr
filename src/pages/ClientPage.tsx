import { Mail, MessageCircle, Pencil, Phone, Plus, Trash2, UserX } from 'lucide-react'
import { useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { ContractCard } from '../components/ContractCard'
import { Documents } from '../components/Documents'
import {
  ClientExtraFields,
  ClientMainFields,
  draftFromClient,
  parseClientDraft,
  type ClientDraft,
  type DraftErrors,
} from '../components/forms'
import { PageHeader, Section } from '../components/PageHeader'
import { useQuickAdd } from '../components/QuickAdd'
import { ClientTypeChip } from '../components/ui/Badges'
import { Button, ButtonLink, buttonClass } from '../components/ui/Button'
import { useConfirm } from '../components/ui/confirm'
import { EmptyState } from '../components/ui/EmptyState'
import { Modal } from '../components/ui/Modal'
import { FullScreenSpinner } from '../components/ui/Spinner'
import { useCrmActions, useCrmData } from '../data/store'
import { errorMessage } from '../lib/errors'
import { formatDate, formatEUR } from '../lib/format'
import { telHref, waHref } from '../lib/phone'
import type { Client } from '../lib/types'

export function ClientPage() {
  const { id } = useParams()
  const { clientById, rows, isLoading } = useCrmData()
  const { deleteClient } = useCrmActions()
  const openQuickAdd = useQuickAdd()
  const confirm = useConfirm()
  const navigate = useNavigate()
  const [editing, setEditing] = useState(false)

  const client = id ? clientById.get(id) : undefined
  const contracts = useMemo(
    () =>
      rows
        .filter((r) => r.client_id === id)
        .sort((a, b) => (a.status === b.status ? b.created_at.localeCompare(a.created_at) : a.status === 'offen' ? -1 : 1)),
    [rows, id],
  )
  const totals = useMemo(() => {
    let open = 0
    let closed = 0
    let commission = 0
    for (const r of contracts) {
      if (r.status === 'offen') open += 1
      else {
        closed += 1
        commission += r.commission ?? 0
      }
    }
    return { open, closed, commission }
  }, [contracts])

  if (isLoading) return <FullScreenSpinner />
  if (!client) {
    return (
      <EmptyState
        icon={<UserX className="size-6" />}
        title="Kunde nicht gefunden"
        text="Vielleicht wurde er gelöscht."
        action={<ButtonLink to="/kunden">Zu den Kunden</ButtonLink>}
      />
    )
  }

  async function onDelete(c: Client) {
    const ok = await confirm({
      title: 'Kunde löschen?',
      text: (
        <>
          <strong>{c.full_name}</strong> wird mit {contracts.length} {contracts.length === 1 ? 'Vertrag' : 'Verträgen'} und
          allen Dokumenten endgültig gelöscht. Das lässt sich nicht rückgängig machen.
        </>
      ),
      confirmLabel: 'Endgültig löschen',
      danger: true,
    })
    if (!ok) return
    try {
      await deleteClient(c.id)
      toast.success(`${c.full_name} gelöscht`)
      navigate('/kunden', { replace: true })
    } catch (e) {
      toast.error(errorMessage(e))
    }
  }

  return (
    <>
      <PageHeader
        back
        title={client.full_name}
        subtitle={
          <span className="flex items-center gap-2">
            <ClientTypeChip type={client.client_type} /> Kunde seit {formatDate(client.created_at)}
          </span>
        }
        actions={
          <>
            <Button icon={<Pencil className="size-4" />} onClick={() => setEditing(true)}>
              Bearbeiten
            </Button>
            <Button variant="danger" icon={<Trash2 className="size-4" />} onClick={() => void onDelete(client)}>
              Löschen
            </Button>
          </>
        }
      />

      <div className="mb-8 flex flex-wrap gap-2">
        <a href={telHref(client.phone)} className={buttonClass('primary', 'lg', 'flex-1 sm:flex-none')}>
          <Phone className="size-5" /> Anrufen
        </a>
        <a
          href={waHref(client.phone)}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonClass('secondary', 'lg', 'flex-1 sm:flex-none text-[#128C4A] dark:text-[#4fd18b]')}
        >
          <MessageCircle className="size-5" /> WhatsApp
        </a>
        {client.email && (
          <a href={`mailto:${client.email}`} className={buttonClass('secondary', 'lg', 'flex-1 sm:flex-none')}>
            <Mail className="size-5" /> E-Mail
          </a>
        )}
      </div>

      <div className="grid gap-8 lg:grid-cols-[1fr_1.4fr]">
        <div className="space-y-8">
          <Section title="Kontakt">
            <dl className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface text-[15px]">
              <Row label="Telefon">
                <a href={telHref(client.phone)} className="tabular hover:underline">
                  {client.phone}
                </a>
              </Row>
              <Row label="E-Mail">{client.email ? <a href={`mailto:${client.email}`} className="break-all hover:underline">{client.email}</a> : '—'}</Row>
              <Row label="Adresse">{client.address || '—'}</Row>
              {client.notes && <Row label="Notizen"><span className="whitespace-pre-wrap">{client.notes}</span></Row>}
            </dl>
          </Section>
          <Section title="Bilanz">
            <div className="grid grid-cols-3 overflow-hidden rounded-2xl border border-line bg-surface text-center">
              <Stat label="Offen" value={String(totals.open)} className="text-open" />
              <Stat label="Abgeschlossen" value={String(totals.closed)} className="text-closed" />
              <Stat label="Provision erzielt" value={formatEUR(totals.commission)} />
            </div>
          </Section>
          <Section title="Dokumente">
            <Documents clientId={client.id} />
          </Section>
        </div>

        <Section
          title={`Verträge (${contracts.length})`}
          actions={
            <Button size="sm" variant="primary" icon={<Plus className="size-4" />} onClick={() => openQuickAdd({ clientId: client.id })}>
              Vertrag hinzufügen
            </Button>
          }
        >
          {contracts.length === 0 ? (
            <EmptyState title="Noch kein Vertrag" text="Füge den ersten Vertrag für diesen Kunden hinzu." />
          ) : (
            <div className="space-y-2">
              {contracts.map((r) => (
                <ContractCard key={r.id} row={r} showClient={false} />
              ))}
            </div>
          )}
        </Section>
      </div>

      <EditClientModal client={client} open={editing} onClose={() => setEditing(false)} />
    </>
  )
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[110px_1fr] gap-3 px-4 py-3">
      <dt className="text-[13px] text-muted">{label}</dt>
      <dd className="min-w-0">{children}</dd>
    </div>
  )
}

function Stat({ label, value, className }: { label: string; value: string; className?: string }) {
  return (
    <div className="border-r border-line px-2 py-3 last:border-0">
      <div className={`text-[19px] font-bold tabular ${className ?? ''}`}>{value}</div>
      <div className="text-[12px] text-muted">{label}</div>
    </div>
  )
}

function EditClientModal({ client, open, onClose }: { client: Client; open: boolean; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} title="Kunde bearbeiten" size="lg">
      <EditClientForm client={client} onClose={onClose} />
    </Modal>
  )
}

function EditClientForm({ client, onClose }: { client: Client; onClose: () => void }) {
  const { updateClient } = useCrmActions()
  const [draft, setDraft] = useState<ClientDraft>(() => draftFromClient(client))
  const [errors, setErrors] = useState<DraftErrors>({})
  const [busy, setBusy] = useState(false)
  const set = (p: Partial<ClientDraft>) => setDraft((d) => ({ ...d, ...p }))

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    const { input, errors } = parseClientDraft(draft)
    setErrors(errors)
    if (Object.keys(errors).length) return
    setBusy(true)
    try {
      await updateClient(client.id, input)
      toast.success('Änderungen gespeichert')
      onClose()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      <ClientMainFields draft={draft} set={set} errors={errors} />
      <ClientExtraFields draft={draft} set={set} errors={errors} />
      <div className="flex justify-end gap-2">
        <Button onClick={onClose}>Abbrechen</Button>
        <Button type="submit" variant="primary" loading={busy}>
          Änderungen speichern
        </Button>
      </div>
    </form>
  )
}
