import { FileText, Search, User } from 'lucide-react'
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { useCrmData } from '../data/store'
import { CATEGORY_BY_KEY, CLIENT_TYPES } from '../lib/constants'
import { cn } from '../lib/cn'
import { clientMatchesQuery, rowMatchesQuery } from '../lib/filters'
import { useHotkeys } from '../lib/useHotkeys'
import { StatusBadge } from './ui/Badges'

const SearchContext = createContext<() => void>(() => {})
export const useOpenSearch = () => useContext(SearchContext)

interface Hit {
  key: string
  to: string
  icon: ReactNode
  title: string
  meta: ReactNode
}

export function SearchProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const openSearch = useCallback(() => setOpen(true), [])
  useHotkeys(useMemo(() => ({ 'mod+k': openSearch, '/': openSearch }), [openSearch]))
  return (
    <SearchContext.Provider value={openSearch}>
      {children}
      {open && <Palette onClose={() => setOpen(false)} />}
    </SearchContext.Provider>
  )
}

function Palette({ onClose }: { onClose: () => void }) {
  const { clients, rows } = useCrmData()
  const navigate = useNavigate()
  const ref = useRef<HTMLDialogElement>(null)
  const [q, setQ] = useState('')
  const [active, setActive] = useState(0)

  useEffect(() => {
    ref.current?.showModal()
  }, [])

  const hits = useMemo<Hit[]>(() => {
    const query = q.trim()
    if (!query) return []
    const cs = clients.filter((c) => clientMatchesQuery(c, query)).slice(0, 6)
    const ks = rows.filter((r) => rowMatchesQuery(r, query)).slice(0, 8)
    return [
      ...cs.map((c) => ({
        key: c.id,
        to: `/kunden/${c.id}`,
        icon: <User className="size-4" />,
        title: c.full_name,
        meta: (
          <span>
            {CLIENT_TYPES[c.client_type].label} · {c.phone}
          </span>
        ),
      })),
      ...ks.map((r) => ({
        key: r.id,
        to: `/vertraege/${r.id}`,
        icon: <FileText className="size-4" />,
        title: `${r.client.full_name} – ${CATEGORY_BY_KEY[r.category].label}`,
        meta: (
          <span className="flex items-center gap-2">
            <StatusBadge status={r.status} />
            {[r.provider_name, r.contract_number].filter(Boolean).join(' · ')}
          </span>
        ),
      })),
    ]
  }, [q, clients, rows])

  const go = (hit: Hit | undefined) => {
    if (!hit) return
    navigate(hit.to)
    onClose()
  }

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onMouseDown={(e) => {
        if (e.target === ref.current) onClose()
      }}
      className="mx-auto mt-[8vh] w-[calc(100%-1.5rem)] max-w-xl bg-transparent p-0 text-text"
    >
      <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl">
        <div className="flex items-center gap-3 border-b border-line px-4">
          <Search className="size-5 text-muted" />
          <input
            autoFocus
            value={q}
            onChange={(e) => {
              setQ(e.target.value)
              setActive(0)
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault()
                setActive((a) => Math.min(a + 1, hits.length - 1))
              } else if (e.key === 'ArrowUp') {
                e.preventDefault()
                setActive((a) => Math.max(a - 1, 0))
              } else if (e.key === 'Enter') {
                e.preventDefault()
                go(hits[active])
              }
            }}
            placeholder="Name, Telefon, Vertragsnummer, Anbieter …"
            aria-label="Suchen"
            className="h-14 w-full bg-transparent text-[16px] outline-none placeholder:text-muted/70"
          />
          <kbd className="hidden rounded border border-line px-1.5 text-[11px] text-muted sm:block">Esc</kbd>
        </div>
        <ul className="max-h-[60vh] overflow-y-auto p-2" role="listbox">
          {q.trim() && hits.length === 0 && (
            <li className="px-3 py-6 text-center text-sm text-muted">Nichts gefunden für „{q.trim()}“.</li>
          )}
          {!q.trim() && <li className="px-3 py-6 text-center text-sm text-muted">Tippe, um Kunden und Verträge zu finden.</li>}
          {hits.map((h, i) => (
            <li key={h.key} role="option" aria-selected={i === active}>
              <button
                type="button"
                onMouseEnter={() => setActive(i)}
                onClick={() => go(h)}
                className={cn(
                  'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left',
                  i === active && 'bg-surface-2',
                )}
              >
                <span className="text-muted">{h.icon}</span>
                <span className="min-w-0">
                  <span className="block truncate font-medium">{h.title}</span>
                  <span className="block truncate text-[13px] text-muted">{h.meta}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </dialog>
  )
}
