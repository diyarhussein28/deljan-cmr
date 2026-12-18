import { Briefcase, User } from 'lucide-react'
import { useMemo, type ReactNode } from 'react'
import { Link } from 'react-router'
import { PageHeader } from '../components/PageHeader'
import { FullScreenSpinner } from '../components/ui/Spinner'
import { useCrmData } from '../data/store'
import { CATEGORIES, CLIENT_TYPES, STATUS_META, type CategoryMeta } from '../lib/constants'
import { folderCounts } from '../lib/stats'
import type { ClientType, Status } from '../lib/types'

export function FoldersPage() {
  const { rows, clients, isLoading } = useCrmData()
  const counts = useMemo(() => folderCounts(rows), [rows])
  const byType = useMemo(() => {
    const out: Record<ClientType, { clients: number; contracts: number }> = {
      privat: { clients: 0, contracts: 0 },
      selbststaendig: { clients: 0, contracts: 0 },
    }
    for (const c of clients) out[c.client_type].clients += 1
    for (const r of rows) out[r.client.client_type].contracts += 1
    return out
  }, [clients, rows])

  if (isLoading) return <FullScreenSpinner />

  return (
    <>
      <PageHeader title="Ordner" subtitle="Ein Tipp öffnet die passende Liste. Abgeschlossene Verträge wandern automatisch ins richtige Regal." />

      <section aria-labelledby="kundentyp" className="mb-10">
        <h2 id="kundentyp" className="mb-3 text-[17px] font-semibold">
          Nach Kundentyp
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <TypeFolder type="privat" icon={<User className="size-5" />} {...byType.privat} />
          <TypeFolder type="selbststaendig" icon={<Briefcase className="size-5" />} {...byType.selbststaendig} />
        </div>
      </section>

      <Shelf status="offen" title="Offen – in Bearbeitung" counts={counts} />
      <Shelf status="abgeschlossen" title="Abgeschlossen" counts={counts} />
    </>
  )
}

function TypeFolder({
  type,
  icon,
  clients,
  contracts,
}: {
  type: ClientType
  icon: ReactNode
  clients: number
  contracts: number
}) {
  return (
    <Link
      to={`/kunden?type=${type}`}
      className="group relative flex items-center gap-4 overflow-hidden rounded-2xl border border-line bg-surface px-5 py-4 hover:border-line-strong"
    >
      {/* hanging-folder tab */}
      <span className="absolute left-5 top-0 h-1.5 w-16 rounded-b-md bg-ink/80" aria-hidden />
      <span className="flex size-11 items-center justify-center rounded-xl bg-surface-2 text-text">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-[17px] font-semibold">{CLIENT_TYPES[type].folder}</span>
        <span className="block text-sm text-muted">
          {clients} {clients === 1 ? 'Kunde' : 'Kunden'}, {contracts} {contracts === 1 ? 'Vertrag' : 'Verträge'}
        </span>
      </span>
    </Link>
  )
}

function Shelf({ status, title, counts }: { status: Status; title: string; counts: Record<string, number> }) {
  return (
    <section aria-label={title} className="mb-10">
      <h2 className="mb-3 flex items-center gap-2 text-[17px] font-semibold">
        <span className={`size-2.5 rounded-full ${status === 'offen' ? 'bg-open' : 'bg-closed'}`} aria-hidden />
        {title}
      </h2>
      <div className="rounded-2xl bg-surface-2 px-3 pt-4 ring-1 ring-line sm:px-5">
        <div className="grid grid-cols-3 gap-3 sm:gap-4 lg:grid-cols-6">
          {CATEGORIES.map((c) => (
            <Binder key={c.key} meta={c} status={status} count={counts[`${c.key}:${status}`] ?? 0} />
          ))}
        </div>
        {/* the shelf board */}
        <div className="-mx-3 mt-0 h-3 rounded-b-2xl border-t-4 border-line-strong bg-line sm:-mx-5" aria-hidden />
      </div>
    </section>
  )
}

function Binder({ meta, status, count }: { meta: CategoryMeta; status: Status; count: number }) {
  const label = meta.short === 'Sonstige' ? 'Haftpflicht / Glas / Sonstige' : meta.label
  return (
    <Link
      to={`/vertraege?cat=${meta.key}&status=${status}`}
      aria-label={`${label} – ${STATUS_META[status].label}: ${count} Verträge`}
      className="group flex h-52 flex-col items-center rounded-t-lg rounded-b-sm px-2 pb-3 pt-3 shadow-[inset_-6px_0_0_rgb(0_0_0/0.12)] transition-transform duration-150 hover:-translate-y-1.5 focus-visible:-translate-y-1.5 motion-reduce:transition-none"
      style={{ background: meta.color }}
    >
      <span className="flex w-full flex-1 flex-col items-center rounded-md bg-white/95 px-1.5 py-2.5 text-center text-[#14213D] shadow-sm">
        <span className="text-[12px] font-semibold leading-tight [hyphens:auto]" lang="de">
          {label}
        </span>
        <span className={`mt-1 text-[11px] font-semibold ${status === 'offen' ? 'text-[#c8283f]' : 'text-[#157a46]'}`}>
          {STATUS_META[status].label}
        </span>
        <span className="mt-auto text-[30px] font-bold leading-none tabular">{count}</span>
      </span>
      <span className="mt-3 size-7 rounded-full bg-black/25 ring-[3px] ring-white/35" aria-hidden />
    </Link>
  )
}
