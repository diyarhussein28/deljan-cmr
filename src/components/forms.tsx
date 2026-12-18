import { useId } from 'react'
import { CATEGORIES, CLIENT_TYPES, STATUS_META, SUB_CATEGORY_SUGGESTIONS } from '../lib/constants'
import { cn } from '../lib/cn'
import { fromLocalInput, moneyToInput, parseMoney, toLocalInput } from '../lib/format'
import type { Category, Client, ClientInput, ClientType, Contract, ContractInput, Status } from '../lib/types'
import { Field, Input, Segmented, Textarea } from './ui/Field'

// ------------------------------------------------------------------ contract

export interface ContractDraft {
  category: Category
  sub_category: string
  status: Status
  provider_name: string
  contract_number: string
  premium: string
  commission: string
  follow_up_at: string
  notes: string
}

export function emptyContractDraft(over: Partial<ContractDraft> = {}): ContractDraft {
  return {
    category: 'strom',
    sub_category: '',
    status: 'offen',
    provider_name: '',
    contract_number: '',
    premium: '',
    commission: '',
    follow_up_at: '',
    notes: '',
    ...over,
  }
}

export function draftFromContract(c: Contract): ContractDraft {
  return {
    category: c.category,
    sub_category: c.sub_category ?? '',
    status: c.status,
    provider_name: c.provider_name ?? '',
    contract_number: c.contract_number ?? '',
    premium: moneyToInput(c.premium_amount),
    commission: moneyToInput(c.commission),
    follow_up_at: toLocalInput(c.follow_up_at),
    notes: c.notes ?? '',
  }
}

export type DraftErrors = Partial<Record<'premium' | 'commission' | 'full_name' | 'phone' | 'email', string>>

const blank = (s: string) => (s.trim() ? s.trim() : null)

export function parseContractDraft(d: ContractDraft): { input: ContractInput; errors: DraftErrors } {
  const errors: DraftErrors = {}
  const premium = parseMoney(d.premium)
  const commission = parseMoney(d.commission)
  if (Number.isNaN(premium)) errors.premium = 'Bitte eine Zahl eingeben, z. B. 49,90'
  if (Number.isNaN(commission)) errors.commission = 'Bitte eine Zahl eingeben, z. B. 120'
  return {
    errors,
    input: {
      category: d.category,
      sub_category: blank(d.sub_category),
      status: d.status,
      provider_name: blank(d.provider_name),
      contract_number: blank(d.contract_number),
      premium_amount: Number.isNaN(premium) ? null : premium,
      commission: Number.isNaN(commission) ? null : commission,
      follow_up_at: fromLocalInput(d.follow_up_at),
      notes: blank(d.notes),
    },
  }
}

export function CategoryPicker({ value, onChange }: { value: Category; onChange: (c: Category) => void }) {
  return (
    <div role="radiogroup" aria-label="Sparte" className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {CATEGORIES.map((c) => {
        const active = c.key === value
        return (
          <button
            key={c.key}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(c.key)}
            className={cn(
              'flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-sm font-medium transition-colors',
              active ? 'border-ink bg-surface-2 ring-1 ring-ink' : 'border-line-strong hover:bg-surface-2',
            )}
          >
            <span className="h-5 w-1.5 shrink-0 rounded-sm" style={{ background: c.color }} aria-hidden />
            <span className="leading-tight">{c.short === 'Sonstige' ? 'Haftpflicht / Glas / Sonst.' : c.label}</span>
          </button>
        )
      })}
    </div>
  )
}

export function StatusPicker({ value, onChange }: { value: Status; onChange: (s: Status) => void }) {
  return (
    <Segmented<Status>
      name="Status"
      value={value}
      onChange={onChange}
      options={[
        { value: 'offen', label: <span className={value === 'offen' ? 'text-open' : ''}>{STATUS_META.offen.label}</span> },
        {
          value: 'abgeschlossen',
          label: <span className={value === 'abgeschlossen' ? 'text-closed' : ''}>{STATUS_META.abgeschlossen.label}</span>,
        },
      ]}
    />
  )
}

export function ClientTypePicker({ value, onChange }: { value: ClientType; onChange: (t: ClientType) => void }) {
  return (
    <Segmented<ClientType>
      name="Kundentyp"
      value={value}
      onChange={onChange}
      options={[
        { value: 'privat', label: CLIENT_TYPES.privat.label },
        { value: 'selbststaendig', label: CLIENT_TYPES.selbststaendig.label },
      ]}
    />
  )
}

/** All optional contract fields (everything except category/status). */
export function ContractDetailFields({
  draft,
  set,
  errors,
  providers,
}: {
  draft: ContractDraft
  set: (patch: Partial<ContractDraft>) => void
  errors: DraftErrors
  providers: string[]
}) {
  const subList = useId()
  const providerList = useId()
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Unterkategorie">
        {(id) => (
          <>
            <Input
              id={id}
              list={subList}
              value={draft.sub_category}
              placeholder={SUB_CATEGORY_SUGGESTIONS[draft.category][0]}
              onChange={(e) => set({ sub_category: e.target.value })}
            />
            <datalist id={subList}>
              {SUB_CATEGORY_SUGGESTIONS[draft.category].map((s) => (
                <option key={s} value={s} />
              ))}
            </datalist>
          </>
        )}
      </Field>
      <Field label="Anbieter / Gesellschaft">
        {(id) => (
          <>
            <Input
              id={id}
              list={providerList}
              value={draft.provider_name}
              placeholder="z. B. E.ON, Allianz"
              onChange={(e) => set({ provider_name: e.target.value })}
            />
            <datalist id={providerList}>
              {providers.map((p) => (
                <option key={p} value={p} />
              ))}
            </datalist>
          </>
        )}
      </Field>
      <Field label="Vertragsnummer">
        {(id) => <Input id={id} value={draft.contract_number} onChange={(e) => set({ contract_number: e.target.value })} />}
      </Field>
      <Field label="Wiedervorlage" hint="Datum und Uhrzeit der Erinnerung">
        {(id, desc) => (
          <Input
            id={id}
            aria-describedby={desc}
            type="datetime-local"
            value={draft.follow_up_at}
            onChange={(e) => set({ follow_up_at: e.target.value })}
          />
        )}
      </Field>
      <Field label="Beitrag (€)" error={errors.premium}>
        {(id, desc) => (
          <Input
            id={id}
            aria-describedby={desc}
            aria-invalid={!!errors.premium}
            inputMode="decimal"
            placeholder="0,00"
            className="tabular"
            value={draft.premium}
            onChange={(e) => set({ premium: e.target.value })}
          />
        )}
      </Field>
      <Field label="Provision (€)" error={errors.commission}>
        {(id, desc) => (
          <Input
            id={id}
            aria-describedby={desc}
            aria-invalid={!!errors.commission}
            inputMode="decimal"
            placeholder="0,00"
            className="tabular"
            value={draft.commission}
            onChange={(e) => set({ commission: e.target.value })}
          />
        )}
      </Field>
      <Field label="Notizen" className="sm:col-span-2">
        {(id) => <Textarea id={id} value={draft.notes} onChange={(e) => set({ notes: e.target.value })} />}
      </Field>
    </div>
  )
}

// -------------------------------------------------------------------- client

export interface ClientDraft {
  full_name: string
  client_type: ClientType
  phone: string
  email: string
  address: string
  notes: string
}

export function emptyClientDraft(over: Partial<ClientDraft> = {}): ClientDraft {
  return { full_name: '', client_type: 'privat', phone: '', email: '', address: '', notes: '', ...over }
}

export function draftFromClient(c: Client): ClientDraft {
  return {
    full_name: c.full_name,
    client_type: c.client_type,
    phone: c.phone,
    email: c.email ?? '',
    address: c.address ?? '',
    notes: c.notes ?? '',
  }
}

export function parseClientDraft(d: ClientDraft): { input: ClientInput; errors: DraftErrors } {
  const errors: DraftErrors = {}
  if (!d.full_name.trim()) errors.full_name = 'Bitte den Namen eintragen.'
  if (d.phone.replace(/\D/g, '').length < 5) errors.phone = 'Bitte eine gültige Telefonnummer eintragen.'
  if (d.email.trim() && !/^\S+@\S+\.\S+$/.test(d.email.trim())) errors.email = 'Diese E-Mail-Adresse sieht nicht gültig aus.'
  return {
    errors,
    input: {
      full_name: d.full_name.trim(),
      client_type: d.client_type,
      phone: d.phone.trim(),
      email: blank(d.email),
      address: blank(d.address),
      notes: blank(d.notes),
    },
  }
}

export function ClientMainFields({
  draft,
  set,
  errors,
  autoFocus,
}: {
  draft: ClientDraft
  set: (patch: Partial<ClientDraft>) => void
  errors: DraftErrors
  autoFocus?: boolean
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Name" required error={errors.full_name}>
        {(id, desc) => (
          <Input
            id={id}
            aria-describedby={desc}
            aria-invalid={!!errors.full_name}
            autoFocus={autoFocus}
            autoComplete="off"
            placeholder="Vor- und Nachname / Firma"
            value={draft.full_name}
            onChange={(e) => set({ full_name: e.target.value })}
          />
        )}
      </Field>
      <Field label="Telefon" required error={errors.phone}>
        {(id, desc) => (
          <Input
            id={id}
            aria-describedby={desc}
            aria-invalid={!!errors.phone}
            type="tel"
            inputMode="tel"
            autoComplete="off"
            placeholder="0176 1234567"
            value={draft.phone}
            onChange={(e) => set({ phone: e.target.value })}
          />
        )}
      </Field>
      <div className="flex flex-col gap-1.5 sm:col-span-2">
        <span className="text-[13px] font-medium text-muted">Kundentyp</span>
        <ClientTypePicker value={draft.client_type} onChange={(client_type) => set({ client_type })} />
      </div>
    </div>
  )
}

export function ClientExtraFields({
  draft,
  set,
  errors,
}: {
  draft: ClientDraft
  set: (patch: Partial<ClientDraft>) => void
  errors: DraftErrors
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="E-Mail" error={errors.email}>
        {(id, desc) => (
          <Input
            id={id}
            aria-describedby={desc}
            aria-invalid={!!errors.email}
            type="email"
            autoComplete="off"
            value={draft.email}
            onChange={(e) => set({ email: e.target.value })}
          />
        )}
      </Field>
      <Field label="Adresse">
        {(id) => <Input id={id} autoComplete="off" value={draft.address} onChange={(e) => set({ address: e.target.value })} />}
      </Field>
      <Field label="Notizen zum Kunden" className="sm:col-span-2">
        {(id) => <Textarea id={id} value={draft.notes} onChange={(e) => set({ notes: e.target.value })} />}
      </Field>
    </div>
  )
}

export function knownProviders(contracts: { provider_name: string | null }[]): string[] {
  const set = new Set<string>()
  for (const c of contracts) if (c.provider_name?.trim()) set.add(c.provider_name.trim())
  return [...set].sort((a, b) => a.localeCompare(b, 'de'))
}
