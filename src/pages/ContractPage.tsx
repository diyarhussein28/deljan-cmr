import { AlarmClockPlus, Check, FileX, MessageCircle, Pencil, Phone, RotateCcw, Trash2 } from 'lucide-react'
import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { useContractStatus } from '../components/ContractCard'
import { Documents } from '../components/Documents'
import { FollowUpButtons, useFollowUpActions } from '../components/followupActions'
import {
  CategoryPicker,
  ContractDetailFields,
  StatusPicker,
  draftFromContract,
  knownProviders,
  parseContractDraft,
  type ContractDraft,
  type DraftErrors,
} from '../components/forms'
import { PageHeader, Section } from '../components/PageHeader'
import { ClientTypeChip, StatusBadge } from '../components/ui/Badges'
import { Button, ButtonLink, IconLink } from '../components/ui/Button'
import { useConfirm } from '../components/ui/confirm'
import { EmptyState } from '../components/ui/EmptyState'
import { Input } from '../components/ui/Field'
import { Menu } from '../components/ui/Menu'
import { Modal } from '../components/ui/Modal'
import { FullScreenSpinner } from '../components/ui/Spinner'
import { useCrmActions, useCrmData } from '../data/store'
import { CATEGORY_BY_KEY } from '../lib/constants'
import { errorMessage } from '../lib/errors'
import { formatDate, formatDateTime, formatEUR, relativeDay } from '../lib/format'
import { isPastDue, snoozeTo } from '../lib/followups'
import { telHref, waHref } from '../lib/phone'
import type { ContractRow } from '../lib/types'

export function ContractPage() {
  const { id } = useParams()
  const { rows, isLoading } = useCrmData()
  const { deleteContract } = useCrmActions()
  const { close, reopen } = useContractStatus()
  const confirm = useConfirm()
  const navigate = useNavigate()
  const [editing, setEditing] = useState(false)
  const [justClosed, setJustClosed] = useState(false)

  const row = rows.find((r) => r.id === id)

  if (isLoading) return <FullScreenSpinner />
  if (!row) {
    return (
      <EmptyState
        icon={<FileX className="size-6" />}
        title="Vertrag nicht gefunden"
        text="Vielleicht wurde er gelöscht."
        action={<ButtonLink to="/vertraege">Zu den Verträgen</ButtonLink>}
      />
    )
  }

  const meta = CATEGORY_BY_KEY[row.category]
  const closed = row.status === 'abgeschlossen'

  async function onDelete(r: ContractRow) {
    const ok = await confirm({
      title: 'Vertrag löschen?',
      text: `${meta.label} von ${r.client.full_name} wird endgültig gelöscht. Dokumente bleiben beim Kunden.`,
      confirmLabel: 'Löschen',
      danger: true,
    })
    if (!ok) return
    try {
      await deleteContract(r.id)
      toast.success('Vertrag gelöscht')
      navigate(`/kunden/${r.client_id}`, { replace: true })
    } catch (e) {
      toast.error(errorMessage(e))
    }
  }

  return (
    <>
      <PageHeader
        back
        title={
          <span className="flex items-center gap-3">
            <span className="h-7 w-2 rounded-sm" style={{ background: meta.color }} aria-hidden />
            {meta.label}
          </span>
        }
        subtitle={
          <span className="flex flex-wrap items-center gap-2">
            <Link to={`/kunden/${row.client_id}`} className="font-medium text-text hover:underline">
              {row.client.full_name}
            </Link>
            <ClientTypeChip type={row.client.client_type} />
            <StatusBadge status={row.status} />
          </span>
        }
        actions={
          <>
            <Button icon={<Pencil className="size-4" />} onClick={() => setEditing(true)}>
              Bearbeiten
            </Button>
            <Button variant="danger" icon={<Trash2 className="size-4" />} onClick={() => void onDelete(row)}>
              Löschen
            </Button>
          </>
        }
      />

      {/* Status panel: the stamp lives here */}
      <section className="relative mb-8 overflow-hidden rounded-2xl border border-line bg-surface p-5">
        {closed ? (
          <div className="flex flex-wrap items-center gap-5">
            <div
              className={`stamp ${justClosed ? 'stamp-animate' : ''} rounded-lg border-[3px] border-closed px-4 py-2 text-center text-closed`}
              aria-hidden
            >
              <div className="text-[19px] font-bold tracking-[0.12em]">ABGESCHLOSSEN</div>
              <div className="text-[13px] font-semibold tabular">{formatDate(row.closed_at)}</div>
            </div>
            <div className="min-w-0 flex-1 text-sm text-muted">
              Abgeschlossen am {formatDateTime(row.closed_at)}. Der Vertrag liegt jetzt im Ordner „{meta.label} – Abgeschlossen“.
            </div>
            <Button icon={<RotateCcw className="size-4" />} onClick={() => void reopen(row)}>
              Wieder öffnen
            </Button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-4">
            <div className="min-w-0 flex-1">
              <div className="font-semibold">Dieser Vertrag ist noch offen.</div>
              <div className="text-sm text-muted">Ein Tipp verschiebt ihn in „{meta.label} – Abgeschlossen“ und speichert das Datum.</div>
            </div>
            <Button
              variant="success"
              size="lg"
              icon={<Check className="size-5" strokeWidth={3} />}
              onClick={() => {
                setJustClosed(true)
                void close(row)
              }}
            >
              Abschließen
            </Button>
          </div>
        )}
        {closed && !row.contract_number && <MissingNumber row={row} />}
      </section>

      <div className="grid gap-8 lg:grid-cols-[1.3fr_1fr]">
        <div className="space-y-8">
          <Section title="Vertragsdaten">
            <dl className="grid overflow-hidden rounded-2xl border border-line bg-surface sm:grid-cols-2">
              <Item label="Sparte">{meta.label}</Item>
              <Item label="Unterkategorie">{row.sub_category || '—'}</Item>
              <Item label="Anbieter">{row.provider_name || '—'}</Item>
              <Item label="Vertragsnummer">{row.contract_number || '—'}</Item>
              <Item label="Beitrag">
                <span className="tabular">{formatEUR(row.premium_amount)}</span>
              </Item>
              <Item label="Provision">
                <span className="font-semibold tabular">{formatEUR(row.commission)}</span>
              </Item>
              <Item label="Angelegt am">{formatDateTime(row.created_at)}</Item>
              <Item label="Abgeschlossen am">{row.closed_at ? formatDateTime(row.closed_at) : '—'}</Item>
              {row.notes && (
                <Item label="Notizen" wide>
                  <span className="whitespace-pre-wrap">{row.notes}</span>
                </Item>
              )}
            </dl>
          </Section>
          <Section title="Dokumente zu diesem Vertrag">
            <Documents clientId={row.client_id} contractId={row.id} />
          </Section>
        </div>

        <div className="space-y-8">
          <Section title="Wiedervorlage">
            <FollowUpPanel row={row} onEdit={() => setEditing(true)} />
          </Section>
          <Section title="Kunde kontaktieren">
            <div className="flex items-center gap-2 rounded-2xl border border-line bg-surface px-4 py-3">
              <div className="min-w-0 flex-1">
                <div className="truncate font-medium">{row.client.full_name}</div>
                <div className="text-sm text-muted tabular">{row.client.phone}</div>
              </div>
              <IconLink href={telHref(row.client.phone)} label="Anrufen" tone="call">
                <Phone className="size-5" />
              </IconLink>
              <IconLink href={waHref(row.client.phone)} target="_blank" rel="noopener noreferrer" label="WhatsApp öffnen" tone="whatsapp">
                <MessageCircle className="size-5" />
              </IconLink>
            </div>
          </Section>
        </div>
      </div>

      <Modal open={editing} onClose={() => setEditing(false)} title="Vertrag bearbeiten" size="lg">
        <EditContractForm row={row} onClose={() => setEditing(false)} />
      </Modal>
    </>
  )
}

function Item({ label, children, wide }: { label: string; children: ReactNode; wide?: boolean }) {
  return (
    <div className={`border-b border-line px-4 py-3 sm:odd:border-r ${wide ? 'sm:col-span-2' : ''}`}>
      <dt className="text-[13px] text-muted">{label}</dt>
      <dd className="mt-0.5 min-w-0 break-words">{children}</dd>
    </div>
  )
}

function MissingNumber({ row }: { row: ContractRow }) {
  const { updateContract } = useCrmActions()
  const [value, setValue] = useState('')
  const [busy, setBusy] = useState(false)
  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (!value.trim()) return
    setBusy(true)
    try {
      await updateContract(row.id, { contract_number: value.trim() })
      toast.success('Vertragsnummer gespeichert')
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }
  return (
    <form onSubmit={onSubmit} className="mt-4 flex flex-wrap items-center gap-2 rounded-xl bg-warn-bg p-3">
      <label htmlFor="missing-number" className="text-sm font-medium text-warn">
        Vertragsnummer nachtragen
      </label>
      <Input id="missing-number" className="h-9 min-w-40 flex-1" value={value} onChange={(e) => setValue(e.target.value)} />
      <Button size="sm" type="submit" variant="primary" loading={busy} disabled={!value.trim()}>
        Speichern
      </Button>
    </form>
  )
}

function FollowUpPanel({ row, onEdit }: { row: ContractRow; onEdit: () => void }) {
  const { moveTo } = useFollowUpActions()
  const active = row.follow_up_at && !row.follow_up_done

  const setMenu = (
    <Menu
      trigger={(p) => (
        <Button icon={<AlarmClockPlus className="size-4" />} {...p}>
          {active ? 'Neu setzen' : 'Wiedervorlage setzen'}
        </Button>
      )}
      items={[
        { label: 'Morgen, 9:00', onSelect: () => void moveTo(row, snoozeTo(null, 1)) },
        { label: 'In 3 Tagen, 9:00', onSelect: () => void moveTo(row, snoozeTo(null, 3)) },
        { label: 'In einer Woche, 9:00', onSelect: () => void moveTo(row, snoozeTo(null, 7)) },
        { label: 'Datum und Uhrzeit wählen …', onSelect: onEdit },
      ]}
    />
  )

  if (!active) {
    return (
      <div className="space-y-3 rounded-2xl border border-line bg-surface p-4">
        <p className="text-sm text-muted">
          {row.follow_up_done && row.follow_up_at
            ? `Erledigt (war am ${formatDateTime(row.follow_up_at)}).`
            : 'Keine Wiedervorlage geplant.'}
        </p>
        {setMenu}
      </div>
    )
  }

  const late = isPastDue(row)
  return (
    <div className={`space-y-3 rounded-2xl border p-4 ${late ? 'border-open/40 bg-open-bg' : 'border-line bg-surface'}`}>
      <div>
        <div className={`text-[20px] font-bold tabular ${late ? 'text-open' : ''}`}>{formatDateTime(row.follow_up_at)}</div>
        <div className="text-sm text-muted">
          {relativeDay(row.follow_up_at!)}
          {late ? ' – überfällig' : ''}
          {row.follow_up_notified_at ? ' – Erinnerung gesendet' : ''}
        </div>
      </div>
      <FollowUpButtons row={row} />
      <div>{setMenu}</div>
    </div>
  )
}

function EditContractForm({ row, onClose }: { row: ContractRow; onClose: () => void }) {
  const { contracts } = useCrmData()
  const { updateContract } = useCrmActions()
  const [draft, setDraft] = useState<ContractDraft>(() => draftFromContract(row))
  const [errors, setErrors] = useState<DraftErrors>({})
  const [busy, setBusy] = useState(false)
  const set = (p: Partial<ContractDraft>) => setDraft((d) => ({ ...d, ...p }))

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    const { input, errors } = parseContractDraft(draft)
    setErrors(errors)
    if (Object.keys(errors).length) return
    setBusy(true)
    try {
      const followChanged = (input.follow_up_at ?? null) !== (row.follow_up_at ? new Date(row.follow_up_at).toISOString() : null)
      await updateContract(row.id, { ...input, ...(followChanged ? { follow_up_done: false } : {}) })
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
      <div className="space-y-2">
        <span className="text-[13px] font-medium text-muted">Sparte</span>
        <CategoryPicker value={draft.category} onChange={(category) => set({ category })} />
      </div>
      <div className="space-y-2">
        <span className="text-[13px] font-medium text-muted">Status</span>
        <StatusPicker value={draft.status} onChange={(status) => set({ status })} />
      </div>
      <ContractDetailFields draft={draft} set={set} errors={errors} providers={knownProviders(contracts)} />
      <div className="flex justify-end gap-2">
        <Button onClick={onClose}>Abbrechen</Button>
        <Button type="submit" variant="primary" loading={busy}>
          Änderungen speichern
        </Button>
      </div>
    </form>
  )
}
