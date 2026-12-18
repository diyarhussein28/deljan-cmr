import { FileText, Plus, Search, SlidersHorizontal, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'
import { ContractCard } from '../components/ContractCard'
import { ExportMenu } from '../components/ExportMenu'
import { knownProviders } from '../components/forms'
import { PageHeader } from '../components/PageHeader'
import { useQuickAdd } from '../components/QuickAdd'
import { Button } from '../components/ui/Button'
import { EmptyState } from '../components/ui/EmptyState'
import { Input, Select } from '../components/ui/Field'
import { FullScreenSpinner } from '../components/ui/Spinner'
import { useCrmData } from '../data/store'
import { CATEGORIES, CATEGORY_BY_KEY, CLIENT_TYPES, folderLabel } from '../lib/constants'
import { cn } from '../lib/cn'
import {
  filterContracts,
  filterFromParams,
  filterToParams,
  isFilterEmpty,
  sortContracts,
  type ContractFilter,
} from '../lib/filters'

const PAGE = 60

export function filterTitle(f: ContractFilter): string {
  let t: string
  if (f.category && f.status) t = folderLabel(f.category, f.status)
  else if (f.category) t = CATEGORY_BY_KEY[f.category].label
  else if (f.status) t = f.status === 'offen' ? 'Offene Verträge' : 'Abgeschlossene Verträge'
  else t = 'Alle Verträge'
  if (f.clientType) t += ` (${CLIENT_TYPES[f.clientType].label})`
  return t
}

export function ContractsPage() {
  const { rows, contracts, isLoading } = useCrmData()
  const openQuickAdd = useQuickAdd()
  const [params, setParams] = useSearchParams()
  const filter = useMemo(() => filterFromParams(params), [params])
  const [limit, setLimit] = useState(PAGE)
  const [showFilters, setShowFilters] = useState(false)

  const providers = useMemo(() => knownProviders(contracts), [contracts])
  const result = useMemo(() => sortContracts(filterContracts(rows, filter), filter.sort), [rows, filter])

  const update = (patch: Partial<ContractFilter>) => {
    setParams(filterToParams({ ...filter, ...patch }), { replace: true })
    setLimit(PAGE)
  }

  const activeFilters = [filter.clientType, filter.category, filter.status, filter.provider, filter.followUp].filter(Boolean).length
  const title = filterTitle(filter)
  const printQuery = filterToParams(filter).toString()

  if (isLoading) return <FullScreenSpinner />

  return (
    <>
      <PageHeader
        title={title}
        subtitle={`${result.length} ${result.length === 1 ? 'Vertrag' : 'Verträge'}`}
        actions={
          <>
            <ExportMenu rows={result} name={title} printQuery={printQuery} />
            <Button
              variant="primary"
              icon={<Plus className="size-4" />}
              onClick={() => openQuickAdd({ category: filter.category, status: filter.status, clientType: filter.clientType })}
            >
              Neu
            </Button>
          </>
        }
      />

      <div className="mb-5 space-y-3">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <Input
              type="search"
              aria-label="Verträge durchsuchen"
              placeholder="Name, Telefon, Vertragsnummer, Anbieter"
              className="pl-9"
              value={filter.q ?? ''}
              onChange={(e) => update({ q: e.target.value || undefined })}
            />
          </div>
          <Button
            className="lg:hidden"
            aria-expanded={showFilters}
            icon={<SlidersHorizontal className="size-4" />}
            onClick={() => setShowFilters((v) => !v)}
          >
            Filter{activeFilters ? ` (${activeFilters})` : ''}
          </Button>
        </div>

        <div className={cn('grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6', !showFilters && 'hidden lg:grid')}>
          <Select aria-label="Kundentyp" value={filter.clientType ?? ''} onChange={(e) => update({ clientType: (e.target.value || undefined) as ContractFilter['clientType'] })}>
            <option value="">Alle Kundentypen</option>
            <option value="privat">Privat</option>
            <option value="selbststaendig">Selbständig</option>
          </Select>
          <Select aria-label="Sparte" value={filter.category ?? ''} onChange={(e) => update({ category: (e.target.value || undefined) as ContractFilter['category'] })}>
            <option value="">Alle Sparten</option>
            {CATEGORIES.map((c) => (
              <option key={c.key} value={c.key}>
                {c.label}
              </option>
            ))}
          </Select>
          <Select aria-label="Status" value={filter.status ?? ''} onChange={(e) => update({ status: (e.target.value || undefined) as ContractFilter['status'] })}>
            <option value="">Alle Status</option>
            <option value="offen">Offen</option>
            <option value="abgeschlossen">Abgeschlossen</option>
          </Select>
          <Select aria-label="Anbieter" value={filter.provider ?? ''} onChange={(e) => update({ provider: e.target.value || undefined })}>
            <option value="">Alle Anbieter</option>
            {providers.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </Select>
          <Select aria-label="Wiedervorlage" value={filter.followUp ?? ''} onChange={(e) => update({ followUp: (e.target.value || undefined) as ContractFilter['followUp'] })}>
            <option value="">Jede Wiedervorlage</option>
            <option value="overdue">Überfällig</option>
            <option value="today">Heute</option>
            <option value="week">Nächste 7 Tage</option>
            <option value="any">Mit offenem Termin</option>
          </Select>
          <Select aria-label="Sortierung" value={filter.sort ?? 'newest'} onChange={(e) => update({ sort: e.target.value === 'newest' ? undefined : (e.target.value as ContractFilter['sort']) })}>
            <option value="newest">Neueste zuerst</option>
            <option value="followup">Nach Wiedervorlage</option>
            <option value="commission">Höchste Provision</option>
            <option value="name">Name A–Z</option>
          </Select>
        </div>

        {!isFilterEmpty(filter) && (
          <button
            type="button"
            onClick={() => {
              setParams(filter.sort ? new URLSearchParams({ sort: filter.sort }) : new URLSearchParams(), { replace: true })
            }}
            className="inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-text"
          >
            <X className="size-4" /> Filter zurücksetzen
          </button>
        )}
      </div>

      {result.length === 0 ? (
        <EmptyState
          icon={<FileText className="size-6" />}
          title={isFilterEmpty(filter) ? 'Noch keine Verträge' : 'Keine Treffer'}
          text={isFilterEmpty(filter) ? 'Leg mit „Neu“ den ersten Vertrag an.' : 'Ändere die Suche oder setze die Filter zurück.'}
        />
      ) : (
        <div className="space-y-2">
          {result.slice(0, limit).map((r) => (
            <ContractCard key={r.id} row={r} />
          ))}
          {result.length > limit && (
            <div className="pt-3 text-center">
              <Button onClick={() => setLimit((l) => l + PAGE)}>Weitere {Math.min(PAGE, result.length - limit)} anzeigen</Button>
            </div>
          )}
        </div>
      )}
    </>
  )
}
