import { BellOff, BellRing, MessageCircle, Phone } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import { FollowUpButtons } from '../components/followupActions'
import { PageHeader } from '../components/PageHeader'
import { IconLink } from '../components/ui/Button'
import { EmptyState } from '../components/ui/EmptyState'
import { FullScreenSpinner } from '../components/ui/Spinner'
import { useCrmData } from '../data/store'
import { CATEGORY_BY_KEY } from '../lib/constants'
import { cn } from '../lib/cn'
import { formatDate, formatTime, relativeDay } from '../lib/format'
import { groupFollowUps, type FollowUpGroups } from '../lib/followups'
import { telHref, waHref } from '../lib/phone'
import { pushPermission } from '../lib/push'
import type { ContractRow } from '../lib/types'

const GROUPS: { key: keyof FollowUpGroups; title: string; tone?: string }[] = [
  { key: 'overdue', title: 'Überfällig', tone: 'text-open' },
  { key: 'today', title: 'Heute', tone: 'text-warn' },
  { key: 'week', title: 'Nächste 7 Tage' },
  { key: 'later', title: 'Später' },
]

export function FollowUpsPage() {
  const { rows, isLoading } = useCrmData()
  // Re-group every minute so "heute" and "überfällig" stay correct while the page is open.
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const t = window.setInterval(() => setNow(new Date()), 60_000)
    return () => window.clearInterval(t)
  }, [])
  const groups = useMemo(() => groupFollowUps(rows, now), [rows, now])
  const total = GROUPS.reduce((n, g) => n + groups[g.key].length, 0)

  if (isLoading) return <FullScreenSpinner />

  return (
    <>
      <PageHeader title="Wiedervorlagen" subtitle={`${total} offene ${total === 1 ? 'Erinnerung' : 'Erinnerungen'}`} />

      {pushPermission() !== 'granted' && (
        <Link
          to="/einstellungen#benachrichtigungen"
          className="mb-6 flex items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-3 text-sm hover:bg-surface-2"
        >
          <BellOff className="size-5 shrink-0 text-muted" />
          <span>
            <strong>Erinnerungen aufs Handy:</strong> Benachrichtigungen sind auf diesem Gerät noch aus. In den Einstellungen
            einschalten.
          </span>
        </Link>
      )}

      {total === 0 ? (
        <EmptyState
          icon={<BellRing className="size-6" />}
          title="Keine offenen Wiedervorlagen"
          text="Setze bei einem offenen Vertrag ein Datum unter „Wiedervorlage“, dann erscheint er hier und du bekommst eine Erinnerung."
        />
      ) : (
        <div className="space-y-8">
          {GROUPS.map((g) =>
            groups[g.key].length ? (
              <section key={g.key} aria-label={g.title}>
                <h2 className={cn('mb-3 text-[17px] font-semibold', g.tone)}>
                  {g.title} <span className="font-normal text-muted">({groups[g.key].length})</span>
                </h2>
                <ul className="space-y-2">
                  {groups[g.key].map((r) => (
                    <FollowUpItem key={r.id} row={r} showDate={g.key !== 'today'} />
                  ))}
                </ul>
              </section>
            ) : null,
          )}
        </div>
      )}
    </>
  )
}

function FollowUpItem({ row, showDate }: { row: ContractRow; showDate: boolean }) {
  const meta = CATEGORY_BY_KEY[row.category]
  return (
    <li className="flex overflow-hidden rounded-2xl border border-line bg-surface">
      <div className="flex w-20 shrink-0 flex-col items-center justify-center border-r border-line bg-surface-2 px-2 py-3 text-center">
        <span className="text-[17px] font-bold tabular">{formatTime(row.follow_up_at)}</span>
        {showDate && <span className="text-[11px] text-muted tabular">{formatDate(row.follow_up_at)}</span>}
      </div>
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
        <div className="min-w-0 flex-1 basis-52">
          <Link to={`/vertraege/${row.id}`} className="block truncate font-semibold hover:underline">
            {row.client.full_name}
          </Link>
          <div className="flex items-center gap-2 text-[13px] text-muted">
            <span className="h-3 w-1.5 rounded-sm" style={{ background: meta.color }} aria-hidden />
            {meta.label}
            {showDate && <span>– {relativeDay(row.follow_up_at!)}</span>}
          </div>
          {row.notes && <p className="mt-1 line-clamp-2 text-[13px] text-muted">{row.notes}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-1">
          <IconLink href={telHref(row.client.phone)} label={`${row.client.full_name} anrufen`} tone="call">
            <Phone className="size-[18px]" />
          </IconLink>
          <IconLink href={waHref(row.client.phone)} target="_blank" rel="noopener noreferrer" label="WhatsApp öffnen" tone="whatsapp">
            <MessageCircle className="size-[18px]" />
          </IconLink>
          <FollowUpButtons row={row} compact />
        </div>
      </div>
    </li>
  )
}
