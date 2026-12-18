import { addMonths, isSameMonth, startOfMonth } from 'date-fns'
import { BellRing, ChevronLeft, ChevronRight, MessageCircle, Phone, Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { ContractCard, FollowUpLabel } from '../components/ContractCard'
import { PageHeader, Section } from '../components/PageHeader'
import { useQuickAdd } from '../components/QuickAdd'
import { Button, IconButton, IconLink } from '../components/ui/Button'
import { EmptyState } from '../components/ui/EmptyState'
import { FullScreenSpinner } from '../components/ui/Spinner'
import { useCrmData } from '../data/store'
import { CATEGORIES, CATEGORY_BY_KEY } from '../lib/constants'
import { cn } from '../lib/cn'
import { sortContracts } from '../lib/filters'
import { groupFollowUps } from '../lib/followups'
import { formatEURShort, monthLabel } from '../lib/format'
import { telHref, waHref } from '../lib/phone'
import { monthStats } from '../lib/stats'

const longDate = new Intl.DateTimeFormat('de-DE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

export function DashboardPage() {
  const { rows, clients, isLoading } = useCrmData()
  const openQuickAdd = useQuickAdd()
  const [month, setMonth] = useState(() => startOfMonth(new Date()))
  const stats = useMemo(() => monthStats(rows, month), [rows, month])
  const due = useMemo(() => {
    const g = groupFollowUps(rows)
    return { overdue: g.overdue, today: g.today, list: [...g.overdue, ...g.today] }
  }, [rows])
  const recent = useMemo(() => sortContracts(rows, 'newest').slice(0, 5), [rows])
  const isCurrent = isSameMonth(month, new Date())

  if (isLoading) return <FullScreenSpinner />

  if (clients.length === 0) {
    return (
      <>
        <PageHeader title="Willkommen" subtitle={longDate.format(new Date())} />
        <EmptyState
          title="Noch keine Kunden"
          text="Leg deinen ersten Kunden mit Vertrag an – das dauert keine 30 Sekunden. Danach füllen sich Ordner und Übersicht automatisch."
          action={
            <Button variant="primary" icon={<Plus className="size-4" />} onClick={() => openQuickAdd()}>
              Ersten Kunden anlegen
            </Button>
          }
        />
      </>
    )
  }

  const maxTotal = Math.max(1, ...CATEGORIES.map((c) => stats.byCategory[c.key].closed + stats.byCategory[c.key].open))

  return (
    <>
      <PageHeader
        title="Übersicht"
        subtitle={longDate.format(new Date())}
        actions={
          <div className="flex items-center gap-1 rounded-xl border border-line-strong bg-surface p-1">
            <IconButton label="Vorheriger Monat" onClick={() => setMonth((m) => addMonths(m, -1))}>
              <ChevronLeft className="size-5" />
            </IconButton>
            <button
              type="button"
              onClick={() => setMonth(startOfMonth(new Date()))}
              className="min-w-36 px-2 text-center text-sm font-semibold"
              title="Zum aktuellen Monat"
            >
              {monthLabel(month)}
            </button>
            <IconButton label="Nächster Monat" onClick={() => setMonth((m) => addMonths(m, 1))} disabled={isCurrent}>
              <ChevronRight className="size-5" />
            </IconButton>
          </div>
        }
      />

      {/* Monthly ledger */}
      <section
        aria-label={`Kennzahlen ${monthLabel(month)}`}
        className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-3 lg:grid-cols-5"
      >
        <Kpi label="Abgeschlossen" value={String(stats.closed)} tone="closed" to="/vertraege?status=abgeschlossen" />
        <Kpi label={isCurrent ? 'Offen' : 'Offen (bis Monatsende)'} value={String(stats.open)} tone="open" to="/vertraege?status=offen" />
        <Kpi label="Provision erzielt" value={formatEURShort(stats.commissionClosed)} />
        <Kpi label="Provision offen" value={formatEURShort(stats.commissionOpen)} />
        <Kpi label="Neu angelegt" value={String(stats.newInMonth)} className="col-span-2 lg:col-span-1" />
      </section>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1.35fr_1fr]">
        <Section title={`Sparten im ${monthLabel(month).split(' ')[0]}`}>
          <div className="overflow-hidden rounded-2xl border border-line bg-surface">
            <div className="grid grid-cols-[1fr_auto_auto] gap-x-4 border-b border-line px-4 py-2 text-[12px] font-medium text-muted">
              <span>Sparte</span>
              <span className="w-16 text-right">Abgeschl.</span>
              <span className="w-12 text-right">Offen</span>
            </div>
            <ul>
              {CATEGORIES.map((c) => {
                const s = stats.byCategory[c.key]
                return (
                  <li key={c.key} className="border-b border-line last:border-0">
                    <Link
                      to={`/vertraege?cat=${c.key}`}
                      className="grid grid-cols-[1fr_auto_auto] items-center gap-x-4 px-4 py-3 hover:bg-surface-2"
                    >
                      <span className="min-w-0">
                        <span className="flex items-center gap-2 text-[15px] font-medium">
                          <span className="h-4 w-1.5 rounded-sm" style={{ background: c.color }} aria-hidden />
                          <span className="truncate">{c.label}</span>
                        </span>
                        <span className="mt-1.5 flex h-1.5 overflow-hidden rounded-full bg-surface-2" aria-hidden>
                          <span className="bg-closed" style={{ width: `${(s.closed / maxTotal) * 100}%` }} />
                          <span className="bg-open/45" style={{ width: `${(s.open / maxTotal) * 100}%` }} />
                        </span>
                      </span>
                      <span className="w-16 text-right text-[17px] font-semibold text-closed tabular">{s.closed}</span>
                      <span className="w-12 text-right text-[17px] font-semibold text-open tabular">{s.open}</span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          </div>
        </Section>

        <Section
          title="Heute fällig"
          actions={
            <Link to="/wiedervorlagen" className="text-sm font-medium text-accent hover:underline">
              Alle Wiedervorlagen
            </Link>
          }
        >
          {due.list.length === 0 ? (
            <EmptyState
              icon={<BellRing className="size-6" />}
              title="Nichts fällig"
              text="Keine überfälligen oder heutigen Wiedervorlagen."
            />
          ) : (
            <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
              {due.list.slice(0, 7).map((r) => (
                <li key={r.id} className="flex items-center gap-2 px-4 py-2.5">
                  <Link to={`/vertraege/${r.id}`} className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{r.client.full_name}</span>
                    <span className="flex items-center gap-2 text-[13px] text-muted">
                      <FollowUpLabel row={r} />
                      <span className="truncate">{CATEGORY_BY_KEY[r.category].label}</span>
                    </span>
                  </Link>
                  <IconLink href={telHref(r.client.phone)} label={`${r.client.full_name} anrufen`} tone="call">
                    <Phone className="size-[18px]" />
                  </IconLink>
                  <IconLink href={waHref(r.client.phone)} target="_blank" rel="noopener noreferrer" label="WhatsApp öffnen" tone="whatsapp">
                    <MessageCircle className="size-[18px]" />
                  </IconLink>
                </li>
              ))}
              {due.list.length > 7 && (
                <li className="px-4 py-2.5 text-center text-sm">
                  <Link to="/wiedervorlagen" className="font-medium text-accent hover:underline">
                    + {due.list.length - 7} weitere
                  </Link>
                </li>
              )}
            </ul>
          )}
        </Section>
      </div>

      <Section
        title="Zuletzt angelegt"
        className="mt-8"
        actions={
          <Link to="/vertraege" className="text-sm font-medium text-accent hover:underline">
            Alle Verträge
          </Link>
        }
      >
        <div className="space-y-2">
          {recent.map((r) => (
            <ContractCard key={r.id} row={r} />
          ))}
        </div>
      </Section>
    </>
  )
}

function Kpi({
  label,
  value,
  tone,
  to,
  className,
}: {
  label: string
  value: string
  tone?: 'open' | 'closed'
  to?: string
  className?: string
}) {
  const body = (
    <>
      <div className="text-[13px] text-muted">{label}</div>
      <div
        className={cn(
          'mt-1 text-[28px] font-bold leading-none tracking-tight tabular',
          tone === 'open' && 'text-open',
          tone === 'closed' && 'text-closed',
        )}
      >
        {value}
      </div>
    </>
  )
  const cls = cn('block bg-surface px-4 py-4 sm:px-5', className)
  return to ? (
    <Link to={to} className={cn(cls, 'hover:bg-surface-2')}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  )
}
