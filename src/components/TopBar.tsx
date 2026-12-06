import { useEffect, useMemo, useRef, useState, type Dispatch } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowRight,
  Check,
  ChevronDown,
  Crosshair,
  Download,
  FileText,
  History,
  LayoutGrid,
  List,
  LogOut,
  MoreHorizontal,
  Network,
  PanelRight,
  Play,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  X,
} from 'lucide-react'
import type { WorkspaceState } from '../types'
import type { WorkspaceAction } from '../state/reducer'
import type { SessionUser } from '../lib/api'
import {
  ACCENTS,
  Button,
  BrandMark,
  IconButton,
  Kbd,
  KIND_META,
  cx,
} from './ui/primitives'

export type SyncStatus = 'idle' | 'pending' | 'saving' | 'saved' | 'error'

type Props = {
  state: WorkspaceState
  dispatch: Dispatch<WorkspaceAction>
  onStartJourney: () => void
  onFocusNode: (id: string) => void
  onExit: () => void
  mode?: 'demo' | 'real'
  user?: SessionUser | null
  syncStatus?: SyncStatus
  onAddSource?: () => void
  onSaveNow?: () => void
  onSignOut?: () => void
}

export default function TopBar({
  state,
  dispatch,
  onStartJourney,
  onFocusNode,
  onExit,
  mode = 'demo',
  user,
  syncStatus = 'idle',
  onAddSource,
  onSaveNow,
  onSignOut,
}: Props) {
  const searchRef = useRef<HTMLInputElement>(null)
  const [searchOpen, setSearchOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)

  const q = state.search.trim().toLowerCase()
  const results = useMemo(() => {
    if (!q) return []
    const scored = state.nodes
      .filter((n) => n.data.kind !== 'cluster' && n.data.kind !== 'topic')
      .map((n) => {
        const hay = [
          n.data.title,
          n.data.subtitle,
          n.data.source,
          n.data.meta,
          n.data.authors,
          n.data.question,
          ...(n.data.tags ?? []),
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
        const title = n.data.title.toLowerCase()
        let score = 0
        if (title.startsWith(q)) score = 4
        else if (title.includes(q)) score = 3
        else if (hay.includes(q)) score = 2
        return score ? { node: n, score } : null
      })
      .filter((v): v is { node: WorkspaceState['nodes'][number]; score: number } => !!v)
      .sort((a, b) => b.score - a.score)
    return scored.slice(0, 7)
  }, [q, state.nodes])

  const focus = (id: string) => {
    onFocusNode(id)
    setSearchOpen(false)
    searchRef.current?.blur()
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      const typing =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      if ((e.key === '/' && !typing) || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k')) {
        e.preventDefault()
        searchRef.current?.focus()
        setSearchOpen(true)
      }
      if (e.key === 'Escape') setSearchOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const running = state.journey.status === 'running'
  const saved = Boolean(state.savedAt)
  const isReal = mode === 'real'
  const syncLabel = !isReal
    ? saved
      ? `saved ${state.savedAt}`
      : 'draft'
    : syncStatus === 'saving'
      ? 'saving…'
      : syncStatus === 'pending'
        ? 'unsaved changes'
        : syncStatus === 'error'
          ? 'sync failed'
          : saved
            ? `saved ${state.savedAt}`
            : 'synced'
  const syncTone =
    syncStatus === 'error'
      ? 'text-rose/80'
      : syncStatus === 'saving' || syncStatus === 'pending'
        ? 'text-amber/80'
        : saved || syncStatus === 'saved'
          ? 'text-emerald/80'
          : 'text-zinc-600'
  const syncDot =
    syncStatus === 'error'
      ? 'bg-rose'
      : syncStatus === 'saving' || syncStatus === 'pending'
        ? 'bg-amber'
        : saved || syncStatus === 'saved'
          ? 'bg-emerald'
          : 'bg-zinc-600'

  return (
    <header className="relative z-40 flex h-[52px] shrink-0 items-center gap-3 border-b border-line bg-[#0B0B0E]/95 px-3 backdrop-blur md:gap-4 md:px-4">
      {/* brand + workspace */}
      <div className="flex shrink-0 items-center gap-2.5">
        <BrandMark size={23} className="text-zinc-500" />
        <div className="hidden min-w-0 sm:block">
          <div className="flex items-center gap-1.5">
            <span className="text-[12.5px] font-semibold tracking-[-0.01em] text-zinc-100">
              ResearchGraph
            </span>
            <span className="rounded border border-line px-1 py-[1px] font-mono text-[8px] uppercase tracking-[0.12em] text-zinc-600">
              {isReal ? 'neon' : 'local'}
            </span>
          </div>
          <div className="flex items-center gap-1 font-mono text-[8.5px] text-zinc-600">
            <span>workspace</span>
            <span className="text-zinc-700">/</span>
            <span
              className="max-w-[118px] truncate text-zinc-400"
              title={user ? `@${user.username}` : 'lora-rank-8'}
            >
              {user?.username ?? 'lora-rank-8'}
            </span>
            <span className="mx-1 h-2.5 w-px bg-line" />
            <span className={cx('inline-flex items-center gap-1', syncTone)}>
              <span className={cx('h-1 w-1 rounded-full', syncDot)} />
              {syncLabel}
            </span>
          </div>
        </div>
      </div>

      <div className="mx-0.5 hidden h-6 w-px shrink-0 bg-line md:block" />

      {/* search */}
      <div className="relative min-w-0 max-w-[360px] flex-1">
        <div
          className={cx(
            'flex h-8 items-center gap-2 rounded-md border bg-white/[0.02] pl-2.5 pr-1.5 transition-colors',
            searchOpen ? 'border-amber/40 bg-black/30' : 'border-line hover:border-zinc-600',
          )}
        >
          <Search className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
          <input
            ref={searchRef}
            value={state.search}
            onChange={(e) => {
              dispatch({ type: 'SET_SEARCH', q: e.target.value })
              setSearchOpen(true)
            }}
            onFocus={() => setSearchOpen(true)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && results[0]) {
                e.preventDefault()
                focus(results[0].node.id)
              }
              if (e.key === 'Escape') {
                setSearchOpen(false)
                searchRef.current?.blur()
              }
            }}
            placeholder="Search sources, runs, memories…"
            aria-label="Search workspace"
            className="h-full min-w-0 flex-1 bg-transparent text-[11.5px] text-zinc-200 outline-none placeholder:text-zinc-600"
          />
          {state.search ? (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => {
                dispatch({ type: 'SET_SEARCH', q: '' })
                searchRef.current?.focus()
              }}
              className="grid h-5 w-5 shrink-0 place-items-center rounded text-zinc-600 hover:bg-white/5 hover:text-zinc-200"
            >
              <X className="h-3 w-3" />
            </button>
          ) : (
            <span className="hidden shrink-0 items-center gap-0.5 lg:flex">
              <Kbd>/</Kbd>
            </span>
          )}
        </div>

        <AnimatePresence>
          {searchOpen && q ? (
            <motion.div
              initial={{ opacity: 0, y: -4, scale: 0.99 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -3, scale: 0.99 }}
              transition={{ duration: 0.15 }}
              className="absolute left-0 right-0 top-9 z-50 overflow-hidden rounded-lg border border-line bg-[#101013]/98 shadow-panel backdrop-blur-md"
            >
              {results.length ? (
                <ul className="thin-scroll max-h-[330px] overflow-y-auto py-1">
                  {results.map(({ node }) => {
                    const meta = KIND_META[node.data.kind]
                    const Icon = meta.icon
                    const a = ACCENTS[node.data.accent]
                    return (
                      <li key={node.id}>
                        <button
                          type="button"
                          onClick={() => focus(node.id)}
                          className="flex w-full items-center gap-2 px-2.5 py-2 text-left transition-colors hover:bg-white/[0.05]"
                        >
                          <span
                            className={cx(
                              'grid h-5 w-5 shrink-0 place-items-center rounded',
                              a.bg,
                              a.text,
                            )}
                          >
                            <Icon className="h-3 w-3" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[11px] font-medium text-zinc-200">
                              {node.data.title}
                            </span>
                            <span className="block truncate font-mono text-[8.5px] text-zinc-600">
                              {meta.label} · {node.data.source ?? node.data.meta ?? node.data.agent}
                            </span>
                          </span>
                          <Crosshair className="h-3 w-3 shrink-0 text-zinc-700" />
                        </button>
                      </li>
                    )
                  })}
                </ul>
              ) : (
                <div className="flex items-center gap-2 px-3 py-4 text-[11px] text-zinc-500">
                  <Search className="h-3.5 w-3.5 text-zinc-600" />
                  No node matches “{state.search.trim()}”.
                </div>
              )}
              <div className="flex items-center justify-between border-t border-line-soft px-2.5 py-1.5 font-mono text-[8px] text-zinc-600">
                <span>Enter focuses the best match</span>
                <span>{results.length} result{results.length === 1 ? '' : 's'}</span>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>

      {/* view switcher */}
      <div className="hidden shrink-0 items-center gap-0.5 rounded-md border border-line bg-white/[0.02] p-0.5 sm:flex">
        {(
          [
            ['graph', 'Graph', LayoutGrid],
            ['focus', 'Focus', Crosshair],
            ['list', 'List', List],
          ] as const
        ).map(([view, label, Icon]) => (
          <button
            key={view}
            type="button"
            onClick={() => dispatch({ type: 'SET_VIEW', view })}
            className={cx(
              'inline-flex h-6 items-center gap-1.5 rounded px-2 text-[10px] font-medium transition-colors',
              state.view === view
                ? 'bg-white/[0.08] text-zinc-100'
                : 'text-zinc-500 hover:text-zinc-200',
            )}
            aria-pressed={state.view === view}
          >
            <Icon className="h-3 w-3" />
            <span className="hidden lg:inline">{label}</span>
          </button>
        ))}
      </div>

      <div className="ml-auto flex shrink-0 items-center gap-1.5">
        {isReal ? (
          <Button
            size="xs"
            variant="primary"
            icon={Plus}
            onClick={onAddSource}
            className="hidden sm:inline-flex"
          >
            New source
          </Button>
        ) : (
          <Button
            size="xs"
            variant={running ? 'outline' : 'primary'}
            icon={running ? Sparkles : Play}
            onClick={onStartJourney}
            disabled={running}
            className="hidden sm:inline-flex"
          >
            {running ? `Journey ${Math.min(state.journey.step, 6)}/6` : 'Demo journey'}
          </Button>
        )}
        <Button
          size="xs"
          variant="outline"
          icon={Download}
          onClick={() => dispatch({ type: 'SET_MODAL', modal: 'export' })}
          className="hidden md:inline-flex"
        >
          Export
        </Button>
        <IconButton
          icon={PanelRight}
          label={state.sidebarOpen ? 'Hide agent team' : 'Show agent team'}
          active={state.sidebarOpen}
          onClick={() => dispatch({ type: 'TOGGLE_SIDEBAR' })}
        />
        <div className="relative">
          <IconButton
            icon={MoreHorizontal}
            label="Workspace menu"
            active={menuOpen}
            onClick={() => setMenuOpen((v) => !v)}
          />
          <AnimatePresence>
            {menuOpen ? (
              <>
                <button
                  type="button"
                  aria-label="Close menu"
                  className="fixed inset-0 z-40 cursor-default"
                  onClick={() => setMenuOpen(false)}
                />
                <motion.div
                  initial={{ opacity: 0, y: -5, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -4, scale: 0.98 }}
                  transition={{ duration: 0.15 }}
                  className="absolute right-0 top-9 z-50 w-56 overflow-hidden rounded-lg border border-line bg-[#111114] py-1 shadow-panel"
                >
                  <div className="px-2.5 py-1.5 font-mono text-[8px] uppercase tracking-[0.14em] text-zinc-600">
                    {isReal ? 'Neon workspace' : 'Workspace'}
                  </div>
                  {isReal && user ? (
                    <div className="mx-2 mb-1 rounded-md border border-line bg-white/[0.02] px-2 py-1.5">
                      <p className="truncate text-[11px] font-medium text-zinc-200">
                        @{user.username}
                      </p>
                      <p className="truncate font-mono text-[8px] text-zinc-600">{user.email}</p>
                    </div>
                  ) : null}
                  {onAddSource ? (
                    <MenuRow
                      icon={Plus}
                      label="Add a real source"
                      onClick={() => {
                        onAddSource()
                        setMenuOpen(false)
                      }}
                    />
                  ) : null}
                  <MenuRow
                    icon={Check}
                    label="Save checkpoint"
                    hint="⌘S"
                    onClick={() => {
                      if (onSaveNow) onSaveNow()
                      else dispatch({ type: 'MARK_SAVED' })
                      setMenuOpen(false)
                    }}
                  />
                  <MenuRow
                    icon={FileText}
                    label="Export Markdown / JSON"
                    onClick={() => {
                      dispatch({ type: 'SET_MODAL', modal: 'export' })
                      setMenuOpen(false)
                    }}
                  />
                  <MenuRow
                    icon={History}
                    label="Open memory timeline"
                    onClick={() => {
                      dispatch({ type: 'OPEN_DRAWER', tab: 'memory' })
                      setMenuOpen(false)
                    }}
                  />
                  <div className="my-1 h-px bg-line-soft" />
                  <MenuRow
                    icon={RotateCcw}
                    label="Reset workspace"
                    tone="warn"
                    onClick={() => {
                      dispatch({ type: 'SET_MODAL', modal: 'reset' })
                      setMenuOpen(false)
                    }}
                  />
                  <MenuRow
                    icon={ArrowRight}
                    label="Back to intro"
                    onClick={() => {
                      setMenuOpen(false)
                      onExit()
                    }}
                  />
                  {onSignOut ? (
                    <MenuRow
                      icon={LogOut}
                      label="Sign out"
                      onClick={() => {
                        setMenuOpen(false)
                        onSignOut()
                      }}
                    />
                  ) : null}
                </motion.div>
              </>
            ) : null}
          </AnimatePresence>
        </div>
      </div>
    </header>
  )
}

function MenuRow({
  icon: Icon,
  label,
  hint,
  tone,
  onClick,
}: {
  icon: React.ElementType
  label: string
  hint?: string
  tone?: 'warn'
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cx(
        'flex w-full items-center gap-2 px-2.5 py-1.5 text-left text-[11px] transition-colors hover:bg-white/[0.05]',
        tone === 'warn' ? 'text-rose/90' : 'text-zinc-300',
      )}
    >
      <Icon className="h-3.5 w-3.5 opacity-70" />
      <span className="flex-1">{label}</span>
      {hint ? <span className="font-mono text-[8px] text-zinc-600">{hint}</span> : null}
    </button>
  )
}
