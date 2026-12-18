import { ArrowLeft, Printer } from 'lucide-react'
import { useEffect, useMemo } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { Button } from '../components/ui/Button'
import { FullScreenSpinner } from '../components/ui/Spinner'
import { useCrmData } from '../data/store'
import { CATEGORY_BY_KEY, CLIENT_TYPES, STATUS_META } from '../lib/constants'
import { filterContracts, filterFromParams, sortContracts } from '../lib/filters'
import { formatDate, formatDateTime, formatEUR } from '../lib/format'

/** Print-optimised table. "Als PDF speichern" in the print dialog produces the PDF export. */
export function PrintPage() {
  const { rows, isLoading } = useCrmData()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const filter = useMemo(() => filterFromParams(params), [params])
  const list = useMemo(() => sortContracts(filterContracts(rows, filter), filter.sort ?? 'name'), [rows, filter])
  const title = params.get('title') || 'Verträge'
  const totals = useMemo(
    () => ({
      commission: list.reduce((s, r) => s + (r.commission ?? 0), 0),
      premium: list.reduce((s, r) => s + (r.premium_amount ?? 0), 0),
    }),
    [list],
  )

  useEffect(() => {
    if (isLoading) return
    document.title = `${title} – Deljan CRM`
    const t = setTimeout(() => window.print(), 400)
    return () => {
      clearTimeout(t)
      document.title = 'Deljan CRM'
    }
  }, [isLoading, title])

  if (isLoading) return <FullScreenSpinner />

  return (
    <div className="min-h-dvh bg-white">
    <div className="mx-auto max-w-[1100px] bg-white p-6 text-[#14213D] print:max-w-none print:p-0">
      <style>{'@page { size: A4 landscape; margin: 12mm; }'}</style>
      <div className="no-print mb-6 flex gap-2">
        <Button icon={<ArrowLeft className="size-4" />} onClick={() => navigate(-1)}>
          Zurück
        </Button>
        <Button variant="primary" icon={<Printer className="size-4" />} onClick={() => window.print()}>
          Drucken / Als PDF speichern
        </Button>
      </div>
      <header className="mb-4 flex items-end justify-between border-b-2 border-[#14213D] pb-2">
        <div>
          <div className="text-[11px] font-semibold text-[#5b6475]">Deljan CRM</div>
          <h1 className="text-xl font-bold">{title}</h1>
        </div>
        <div className="text-right text-[11px] text-[#5b6475]">
          Stand {formatDateTime(new Date().toISOString())}
          <br />
          {list.length} Verträge
        </div>
      </header>
      <div className="overflow-x-auto print:overflow-visible">
      <table className="w-full min-w-[900px] border-collapse text-[10.5px] print:min-w-0">
        <thead>
          <tr className="border-b border-[#14213D] text-left">
            {['Kunde', 'Typ', 'Telefon', 'Sparte', 'Status', 'Anbieter', 'Vertragsnr.', 'Beitrag', 'Provision', 'Wiedervorlage', 'Abgeschl.'].map((h) => (
              <th key={h} className={`px-1.5 py-1 font-semibold ${h === 'Beitrag' || h === 'Provision' ? 'text-right' : ''}`}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {list.map((r) => (
            <tr key={r.id} className="break-inside-avoid border-b border-[#dde2ea] align-top">
              <td className="px-1.5 py-1 font-medium">{r.client.full_name}</td>
              <td className="px-1.5 py-1">{CLIENT_TYPES[r.client.client_type].label}</td>
              <td className="px-1.5 py-1 tabular whitespace-nowrap">{r.client.phone}</td>
              <td className="px-1.5 py-1">
                {CATEGORY_BY_KEY[r.category].label}
                {r.sub_category ? ` (${r.sub_category})` : ''}
              </td>
              <td className="px-1.5 py-1">{STATUS_META[r.status].label}</td>
              <td className="px-1.5 py-1">{r.provider_name}</td>
              <td className="px-1.5 py-1">{r.contract_number}</td>
              <td className="px-1.5 py-1 text-right tabular whitespace-nowrap">{r.premium_amount != null ? formatEUR(r.premium_amount) : ''}</td>
              <td className="px-1.5 py-1 text-right tabular whitespace-nowrap">{r.commission != null ? formatEUR(r.commission) : ''}</td>
              <td className="px-1.5 py-1 tabular whitespace-nowrap">{r.follow_up_at && !r.follow_up_done ? formatDateTime(r.follow_up_at) : ''}</td>
              <td className="px-1.5 py-1 tabular">{r.closed_at ? formatDate(r.closed_at) : ''}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="border-t-2 border-[#14213D] font-semibold">
            <td className="px-1.5 py-1.5" colSpan={7}>
              Summe
            </td>
            <td className="px-1.5 py-1.5 text-right tabular whitespace-nowrap">{formatEUR(totals.premium)}</td>
            <td className="px-1.5 py-1.5 text-right tabular whitespace-nowrap">{formatEUR(totals.commission)}</td>
            <td colSpan={2} />
          </tr>
        </tfoot>
      </table>
      </div>
    </div>
    </div>
  )
}
