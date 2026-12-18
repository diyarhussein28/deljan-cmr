import {
  BellRing,
  FileText,
  FolderOpen,
  LayoutDashboard,
  Plus,
  Search,
  Settings,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { useMemo } from 'react'
import { Link, NavLink, Outlet } from 'react-router'
import { useCrmData } from '../data/store'
import { CATEGORIES } from '../lib/constants'
import { cn } from '../lib/cn'
import { groupFollowUps } from '../lib/followups'
import { folderCounts } from '../lib/stats'
import { useOpenSearch } from './CommandPalette'
import { Logo, LogoMark } from './Logo'
import { useQuickAdd } from './QuickAdd'

interface NavItem {
  to: string
  label: string
  icon: LucideIcon
  end?: boolean
}

const NAV: NavItem[] = [
  { to: '/', label: 'Übersicht', icon: LayoutDashboard, end: true },
  { to: '/ordner', label: 'Ordner', icon: FolderOpen },
  { to: '/vertraege', label: 'Verträge', icon: FileText },
  { to: '/kunden', label: 'Kunden', icon: Users },
  { to: '/wiedervorlagen', label: 'Wiedervorlagen', icon: BellRing },
  { to: '/einstellungen', label: 'Einstellungen', icon: Settings },
]

function useDueCount() {
  const { rows } = useCrmData()
  return useMemo(() => {
    const g = groupFollowUps(rows)
    return g.overdue.length + g.today.length
  }, [rows])
}

export function Layout() {
  return (
    <div className="min-h-dvh lg:pl-[272px]">
      <Sidebar />
      <MobileTopBar />
      <main className="mx-auto max-w-[1160px] px-4 pb-32 pt-5 sm:px-6 lg:px-10 lg:pb-16 lg:pt-9">
        <Outlet />
      </main>
      <BottomNav />
    </div>
  )
}

function Sidebar() {
  const openQuickAdd = useQuickAdd()
  const openSearch = useOpenSearch()
  const due = useDueCount()
  const { rows } = useCrmData()
  const counts = useMemo(() => folderCounts(rows), [rows])

  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-[272px] flex-col border-r border-line bg-surface lg:flex">
      <div className="px-5 pb-4 pt-6">
        <Link to="/" aria-label="Zur Übersicht">
          <Logo />
        </Link>
      </div>
      <div className="space-y-2 px-4">
        <button
          type="button"
          onClick={() => openQuickAdd()}
          className="flex h-11 w-full items-center gap-2 rounded-xl bg-ink px-4 text-[15px] font-medium text-ink-contrast shadow-sm hover:opacity-90"
        >
          <Plus className="size-5" /> Neu anlegen
          <kbd className="ml-auto rounded border border-white/25 px-1.5 text-[11px] opacity-70 dark:border-black/25">N</kbd>
        </button>
        <button
          type="button"
          onClick={openSearch}
          className="flex h-10 w-full items-center gap-2 rounded-xl border border-line-strong px-3 text-sm text-muted hover:bg-surface-2"
        >
          <Search className="size-4" /> Suchen …
          <kbd className="ml-auto rounded border border-line px-1.5 text-[11px]">⌘K</kbd>
        </button>
      </div>

      <nav className="mt-5 space-y-0.5 px-3" aria-label="Hauptnavigation">
        {NAV.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-lg px-3 py-2 text-[15px] transition-colors',
                isActive ? 'bg-surface-2 font-semibold text-text' : 'text-muted hover:bg-surface-2 hover:text-text',
              )
            }
          >
            <item.icon className="size-[18px]" />
            {item.label}
            {item.to === '/wiedervorlagen' && due > 0 && (
              <span className="ml-auto rounded-full bg-open px-2 text-[12px] font-semibold text-white tabular dark:text-[#0d1422]">
                {due}
              </span>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="mt-6 flex-1 overflow-y-auto px-5 pb-6">
        <div className="mb-2 text-[12px] font-medium text-muted">Sparten · offen / abgeschlossen</div>
        <ul className="space-y-1">
          {CATEGORIES.map((c) => (
            <li key={c.key} className="flex items-center gap-2 text-sm">
              <span className="h-4 w-1.5 shrink-0 rounded-sm" style={{ background: c.color }} aria-hidden />
              <span className="min-w-0 flex-1 truncate">{c.short === 'Sonstige' ? 'Sonstige' : c.label}</span>
              <Link
                to={`/vertraege?cat=${c.key}&status=offen`}
                title={`${c.label} – Offen`}
                className="rounded-md bg-open-bg px-1.5 text-[12px] font-semibold text-open tabular hover:ring-1 hover:ring-open/40"
              >
                {counts[`${c.key}:offen`]}
              </Link>
              <Link
                to={`/vertraege?cat=${c.key}&status=abgeschlossen`}
                title={`${c.label} – Abgeschlossen`}
                className="rounded-md bg-closed-bg px-1.5 text-[12px] font-semibold text-closed tabular hover:ring-1 hover:ring-closed/40"
              >
                {counts[`${c.key}:abgeschlossen`]}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </aside>
  )
}

function MobileTopBar() {
  const openSearch = useOpenSearch()
  return (
    <header className="safe-top sticky top-0 z-30 border-b border-line bg-surface/90 backdrop-blur lg:hidden">
      <div className="flex h-14 items-center gap-2 px-4">
        <Link to="/" className="flex items-center gap-2 font-bold" aria-label="Zur Übersicht">
          <LogoMark className="size-8" />
          Deljan CRM
        </Link>
        <div className="ml-auto flex items-center">
          <button
            type="button"
            onClick={openSearch}
            aria-label="Suchen"
            className="inline-flex size-10 items-center justify-center rounded-lg text-muted hover:bg-surface-2"
          >
            <Search className="size-5" />
          </button>
          <NavLink
            to="/einstellungen"
            aria-label="Einstellungen"
            className="inline-flex size-10 items-center justify-center rounded-lg text-muted hover:bg-surface-2"
          >
            <Settings className="size-5" />
          </NavLink>
        </div>
      </div>
    </header>
  )
}

function BottomNav() {
  const openQuickAdd = useQuickAdd()
  const due = useDueCount()
  const item = (to: string, label: string, Icon: LucideIcon, end?: boolean, badge?: number) => (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        cn(
          'relative flex flex-1 flex-col items-center gap-0.5 pb-1.5 pt-2 text-[11px] font-medium',
          isActive ? 'text-text' : 'text-muted',
        )
      }
    >
      <Icon className="size-[22px]" />
      {label}
      {!!badge && (
        <span className="absolute left-1/2 top-1 ml-2 min-w-4 rounded-full bg-open px-1 text-center text-[10px] font-bold text-white tabular dark:text-[#0d1422]">
          {badge}
        </span>
      )}
    </NavLink>
  )
  return (
    <nav
      aria-label="Navigation"
      className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 backdrop-blur lg:hidden"
    >
      <div className="mx-auto flex max-w-lg items-end">
        {item('/', 'Übersicht', LayoutDashboard, true)}
        {item('/ordner', 'Ordner', FolderOpen)}
        <div className="flex flex-1 justify-center">
          <button
            type="button"
            onClick={() => openQuickAdd()}
            aria-label="Neu anlegen"
            className="-mt-5 flex size-14 items-center justify-center rounded-2xl bg-ink text-ink-contrast shadow-lg ring-4 ring-bg"
          >
            <Plus className="size-7" />
          </button>
        </div>
        {item('/wiedervorlagen', 'Termine', BellRing, false, due)}
        {item('/kunden', 'Kunden', Users)}
      </div>
    </nav>
  )
}
