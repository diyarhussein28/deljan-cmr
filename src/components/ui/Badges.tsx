import { Check, CircleDot } from 'lucide-react'
import { CATEGORY_BY_KEY, CLIENT_TYPES, STATUS_META } from '../../lib/constants'
import { cn } from '../../lib/cn'
import type { Category, ClientType, Status } from '../../lib/types'

export function StatusBadge({ status, className }: { status: Status; className?: string }) {
  const closed = status === 'abgeschlossen'
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[12px] font-semibold',
        closed ? 'bg-closed-bg text-closed' : 'bg-open-bg text-open',
        className,
      )}
    >
      {closed ? <Check className="size-3.5" strokeWidth={3} /> : <CircleDot className="size-3.5" />}
      {STATUS_META[status].label}
    </span>
  )
}

export function CategoryChip({ category, sub, className }: { category: Category; sub?: string | null; className?: string }) {
  const meta = CATEGORY_BY_KEY[category]
  return (
    <span className={cn('inline-flex items-center gap-1.5 text-[13px] text-muted', className)}>
      <span className="h-3 w-1.5 rounded-sm" style={{ background: meta.color }} aria-hidden />
      <span className="font-medium text-text">{meta.label}</span>
      {sub && <span>· {sub}</span>}
    </span>
  )
}

export function ClientTypeChip({ type }: { type: ClientType }) {
  return (
    <span className="rounded-md border border-line px-1.5 py-px text-[11px] font-medium text-muted">
      {CLIENT_TYPES[type].label}
    </span>
  )
}
