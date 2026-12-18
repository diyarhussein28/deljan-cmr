import { MessageCircle, Phone, Plus, Search, Users } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { ExportMenu } from '../components/ExportMenu'
import { PageHeader } from '../components/PageHeader'
import { useQuickAdd } from '../components/QuickAdd'
import { ClientTypeChip } from '../components/ui/Badges'
import { Button, IconLink } from '../components/ui/Button'
import { EmptyState } from '../components/ui/EmptyState'
import { Input, Segmented } from '../components/ui/Field'
import { FullScreenSpinner } from '../components/ui/Spinner'
import { useCrmData } from '../data/store'
import { CLIENT_TYPES } from '../lib/constants'
import { clientMatchesQuery } from '../lib/filters'
import { telHref, waHref } from '../lib/phone'
import type { ClientType } from '../lib/types'

const PAGE = 80

export function ClientsPage() {
  const { clients, rows, isLoading } = useCrmData()
  const openQuickAdd = useQuickAdd()
  const [params, setParams] = useSearchParams()
  const type = (['privat', 'selbststaendig'] as const).find((t) => t === params.get('type'))
  const q = params.get('q') ?? ''
  const [sort, setSort] = useState<'name' | 'newest'>('name')
  const [limit, setLimit] = useState(PAGE)

  const set = (key: string, value: string | undefined) => {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true })
    setLimit(PAGE)
  }

  const countsByClient = useMemo(() => {
    const m = new Map<string, { open: number; closed: number }>()
    for (const r of rows) {
      const c = m.get(r.client_id) ?? { open: 0, closed: 0 }
      if (r.status === 'offen') c.open += 1
      else c.closed += 1
      m.set(r.client_id, c)
    }
    return m
  }, [rows])

  const list = useMemo(() => {
    const filtered = clients.filter((c) => (!type || c.client_type === type) && clientMatchesQuery(c, q))
    return filtered.sort((a, b) =>
      sort === 'name' ? a.full_name.localeCompare(b.full_name, 'de') : b.created_at.localeCompare(a.created_at),
    )
  }, [clients, type, q, sort])

  const exportRows = useMemo(() => {
    const ids = new Set(list.map((c) => c.id))
    return rows.filter((r) => ids.has(r.client_id))
  }, [list, rows])

  if (isLoading) return <FullScreenSpinner />

  const title = type ? CLIENT_TYPES[type].folder : 'Kunden'

  return (
    <>
      <PageHeader
        title={title}
        subtitle={`${list.length} ${list.length === 1 ? 'Kunde' : 'Kunden'}, ${exportRows.length} Verträge`}
        actions={
          <>
            <ExportMenu rows={exportRows} name={title} printQuery={type ? `type=${type}` : ''} />
            <Button variant="primary" icon={<Plus className="size-4" />} onClick={() => openQuickAdd({ clientType: type })}>
              Neuer Kunde
            </Button>
          </>
        }
      />

      <div className="mb-5 flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <Input
            type="search"
            aria-label="Kunden durchsuchen"
            placeholder="Name, Telefon, E-Mail, Adresse"
            className="pl-9"
            value={q}
            onChange={(e) => set('q', e.target.value || undefined)}
          />
        </div>
        <Segmented<ClientType | 'alle'>
          name="Kundentyp"
          className="sm:w-80"
          value={type ?? 'alle'}
          onChange={(v) => set('type', v === 'alle' ? undefined : v)}
          options={[
            { value: 'alle', label: 'Alle' },
            { value: 'privat', label: 'Privat' },
            { value: 'selbststaendig', label: 'Selbständig' },
          ]}
        />
        <Segmented<'name' | 'newest'>
          name="Sortierung"
          className="sm:w-52"
          value={sort}
          onChange={setSort}
          options={[
            { value: 'name', label: 'A–Z' },
            { value: 'newest', label: 'Neueste' },
          ]}
        />
      </div>

      {list.length === 0 ? (
        <EmptyState
          icon={<Users className="size-6" />}
          title={clients.length === 0 ? 'Noch keine Kunden' : 'Keine Treffer'}
          text={clients.length === 0 ? 'Leg den ersten Kunden mit „Neuer Kunde“ an.' : 'Ändere die Suche oder den Kundentyp.'}
        />
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
          {list.slice(0, limit).map((c) => {
            const n = countsByClient.get(c.id) ?? { open: 0, closed: 0 }
            return (
              <li key={c.id} className="relative flex items-center gap-3 px-4 py-3 hover:bg-surface-2">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <Link to={`/kunden/${c.id}`} className="truncate font-semibold after:absolute after:inset-0">
                      {c.full_name}
                    </Link>
                    <ClientTypeChip type={c.client_type} />
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-muted">
                    <span className="tabular">{c.phone}</span>
                    {n.open > 0 && <span className="font-medium text-open">{n.open} offen</span>}
                    {n.closed > 0 && <span className="font-medium text-closed">{n.closed} abgeschlossen</span>}
                    {n.open + n.closed === 0 && <span>keine Verträge</span>}
                  </div>
                </div>
                <div className="relative z-10 flex">
                  <IconLink href={telHref(c.phone)} label={`${c.full_name} anrufen`} tone="call">
                    <Phone className="size-[18px]" />
                  </IconLink>
                  <IconLink href={waHref(c.phone)} target="_blank" rel="noopener noreferrer" label="WhatsApp öffnen" tone="whatsapp">
                    <MessageCircle className="size-[18px]" />
                  </IconLink>
                </div>
              </li>
            )
          })}
        </ul>
      )}
      {list.length > limit && (
        <div className="pt-4 text-center">
          <Button onClick={() => setLimit((l) => l + PAGE)}>Weitere anzeigen</Button>
        </div>
      )}
    </>
  )
}
