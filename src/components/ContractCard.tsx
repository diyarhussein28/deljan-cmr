import { AlarmClock, Check, MessageCircle, Phone } from 'lucide-react'
import { useCallback } from 'react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { useCrmActions } from '../data/store'
import { CATEGORY_BY_KEY } from '../lib/constants'
import { cn } from '../lib/cn'
import { errorMessage } from '../lib/errors'
import { followUpBucket } from '../lib/followups'
import { formatEUR, formatTime, relativeDay } from '../lib/format'
import { telHref, waHref } from '../lib/phone'
import type { ContractRow } from '../lib/types'
import { ClientTypeChip, StatusBadge } from './ui/Badges'
import { Button, IconLink } from './ui/Button'

/** Close / reopen with an undo toast. */
export function useContractStatus() {
  const { setStatus } = useCrmActions()

  const close = useCallback(
    async (row: ContractRow) => {
      try {
        await setStatus(row.id, 'abgeschlossen')
        toast.success(`Abgeschlossen: ${row.client.full_name} – ${CATEGORY_BY_KEY[row.category].label}`, {
          duration: 6000,
          action: {
            label: 'Rückgängig',
            onClick: () => {
              setStatus(row.id, 'offen').catch((e) => toast.error(errorMessage(e)))
            },
          },
        })
      } catch (e) {
        toast.error(errorMessage(e))
      }
    },
    [setStatus],
  )

  const reopen = useCallback(
    async (row: ContractRow) => {
      try {
        await setStatus(row.id, 'offen')
        toast(`Wieder geöffnet: ${row.client.full_name}`)
      } catch (e) {
        toast.error(errorMessage(e))
      }
    },
    [setStatus],
  )

  return { close, reopen }
}

export function FollowUpLabel({ row, className }: { row: ContractRow; className?: string }) {
  const bucket = followUpBucket(row)
  if (!bucket || !row.follow_up_at) return null
  const late = bucket === 'overdue' || new Date(row.follow_up_at).getTime() < Date.now()
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[12px] font-medium tabular',
        late ? 'bg-open-bg text-open' : bucket === 'today' ? 'bg-warn-bg text-warn' : 'bg-surface-2 text-muted',
        className,
      )}
    >
      <AlarmClock className="size-3.5" />
      {relativeDay(row.follow_up_at)} {formatTime(row.follow_up_at)}
    </span>
  )
}

export function ContractCard({ row, showClient = true }: { row: ContractRow; showClient?: boolean }) {
  const { close } = useContractStatus()
  const meta = CATEGORY_BY_KEY[row.category]
  const details = [row.sub_category, row.provider_name, row.contract_number && `Nr. ${row.contract_number}`].filter(Boolean)

  return (
    <article className="group relative flex overflow-hidden rounded-2xl border border-line bg-surface transition-colors hover:border-line-strong">
      <span className="w-1.5 shrink-0" style={{ background: meta.color }} aria-hidden />
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
        <div className="min-w-0 flex-1 basis-60">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to={`/vertraege/${row.id}`}
              className="truncate text-[16px] font-semibold after:absolute after:inset-0 hover:underline"
            >
              {showClient ? row.client.full_name : meta.label}
            </Link>
            {showClient && <ClientTypeChip type={row.client.client_type} />}
          </div>
          <div className="mt-0.5 truncate text-[13px] text-muted">
            {showClient && <span className="font-medium text-text">{meta.label}</span>}
            {details.length > 0 && <span>{showClient ? ' – ' : ''}{details.join(', ')}</span>}
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <FollowUpLabel row={row} />
            {row.commission != null && (
              <span className="text-[12px] text-muted tabular">Provision {formatEUR(row.commission)}</span>
            )}
          </div>
        </div>
        <div className="relative z-10 flex items-center gap-1">
          <IconLink href={telHref(row.client.phone)} label={`${row.client.full_name} anrufen`} tone="call">
            <Phone className="size-[18px]" />
          </IconLink>
          <IconLink
            href={waHref(row.client.phone)}
            target="_blank"
            rel="noopener noreferrer"
            label="WhatsApp öffnen"
            tone="whatsapp"
          >
            <MessageCircle className="size-[18px]" />
          </IconLink>
          {row.status === 'offen' ? (
            <Button
              size="sm"
              variant="success"
              className="ml-1"
              icon={<Check className="size-4" strokeWidth={3} />}
              onClick={() => void close(row)}
            >
              Abschließen
            </Button>
          ) : (
            <StatusBadge status={row.status} className="ml-1" />
          )}
        </div>
      </div>
    </article>
  )
}
