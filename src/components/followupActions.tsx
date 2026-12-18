import { CalendarPlus, Check, Clock } from 'lucide-react'
import { useCallback } from 'react'
import { toast } from 'sonner'
import { useCrmActions } from '../data/store'
import { CATEGORY_BY_KEY } from '../lib/constants'
import { downloadText } from '../lib/download'
import { errorMessage } from '../lib/errors'
import { formatDateTime } from '../lib/format'
import { snoozeTo } from '../lib/followups'
import { buildIcs } from '../lib/ics'
import type { ContractRow } from '../lib/types'
import { Button } from './ui/Button'
import { Menu } from './ui/Menu'

export function useFollowUpActions() {
  const { updateContract } = useCrmActions()

  const done = useCallback(
    async (row: ContractRow) => {
      try {
        await updateContract(row.id, { follow_up_done: true })
        toast.success(`Erledigt: ${row.client.full_name}`, {
          action: {
            label: 'Rückgängig',
            onClick: () => {
              updateContract(row.id, { follow_up_done: false }).catch((e) => toast.error(errorMessage(e)))
            },
          },
        })
      } catch (e) {
        toast.error(errorMessage(e))
      }
    },
    [updateContract],
  )

  const moveTo = useCallback(
    async (row: ContractRow, when: Date) => {
      try {
        await updateContract(row.id, { follow_up_at: when.toISOString(), follow_up_done: false })
        toast.success(`Wiedervorlage: ${formatDateTime(when.toISOString())}`)
      } catch (e) {
        toast.error(errorMessage(e))
      }
    },
    [updateContract],
  )

  const snooze = useCallback(
    (row: ContractRow, days: number) => moveTo(row, snoozeTo(row.follow_up_at, days)),
    [moveTo],
  )

  const calendar = useCallback((row: ContractRow) => {
    if (!row.follow_up_at) return
    const meta = CATEGORY_BY_KEY[row.category]
    const ics = buildIcs({
      uid: `${row.id}-${new Date(row.follow_up_at).getTime()}`,
      title: `Wiedervorlage: ${row.client.full_name} (${meta.label})`,
      description: [
        `Telefon: ${row.client.phone}`,
        row.provider_name && `Anbieter: ${row.provider_name}`,
        row.notes && `Notiz: ${row.notes}`,
        `${location.origin}/vertraege/${row.id}`,
      ]
        .filter(Boolean)
        .join('\n'),
      start: new Date(row.follow_up_at),
      durationMin: 15,
    })
    downloadText(ics, `Wiedervorlage_${row.client.full_name.replace(/\W+/g, '_')}.ics`, 'text/calendar;charset=utf-8')
  }, [])

  return { done, snooze, moveTo, calendar }
}

/** "Erledigt" + "Verschieben" + "Kalender" for one follow-up. */
export function FollowUpButtons({ row, compact }: { row: ContractRow; compact?: boolean }) {
  const { done, snooze, calendar } = useFollowUpActions()
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <Button size="sm" variant="secondary" icon={<Check className="size-4" />} onClick={() => void done(row)}>
        Erledigt
      </Button>
      <Menu
        trigger={(p) => (
          <Button size="sm" variant="ghost" icon={<Clock className="size-4" />} {...p}>
            {compact ? '' : 'Verschieben'}
          </Button>
        )}
        items={[
          { label: 'Morgen', onSelect: () => void snooze(row, 1) },
          { label: 'In 3 Tagen', onSelect: () => void snooze(row, 3) },
          { label: 'In einer Woche', onSelect: () => void snooze(row, 7) },
          { label: 'In zwei Wochen', onSelect: () => void snooze(row, 14) },
        ]}
      />
      <Button size="sm" variant="ghost" icon={<CalendarPlus className="size-4" />} onClick={() => calendar(row)}>
        {compact ? '' : 'Kalender'}
      </Button>
    </div>
  )
}
