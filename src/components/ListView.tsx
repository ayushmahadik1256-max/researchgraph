import { useMemo, useState, type Dispatch } from 'react'
import {
  ArrowUpRight,
  Check,
  Crosshair,
  Filter,
  FlaskConical,
  GitBranch,
  History,
  ListFilter,
  SearchX,
  Sparkles,
  X,
} from 'lucide-react'
import type { RGNode, WorkspaceState } from '../types'
import type { WorkspaceAction } from '../state/reducer'
import {
  ACCENTS,
  Button,
  KIND_META,
  StatusPill,
  cx,
} from './ui/primitives'

const FILTERS = [
  { id: 'all', label: 'All nodes' },
  { id: 'sources', label: 'Sources' },
  { id: 'runs', label: 'Runs' },
  { id: 'notes', label: 'Notes & memory' },
] as const

const KIND_ORDER: Record<string, number> = {
  paper: 0,
  dataset: 1,
  code: 2,
  question: 3,
  note: 4,
  experiment: 5,
  memory: 6,
}

type Props = {
  state: WorkspaceState
  dispatch: Dispatch<WorkspaceAction>
  onOpenNode: (id: string) => void
}

export default function ListView({ state, dispatch, onOpenNode }: Props) {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]['id']>('all')
  const pending = state.suggestions.filter((s) => s.status === 'pending')
  const query = state.search.trim().toLowerCase()

  const rows = useMemo(() => {
    let nodes = state.nodes.filter(
      (n) => n.data.kind !== 'cluster' && n.data.kind !== 'topic',
    )
    if (filter === 'sources') {
      nodes = nodes.filter((n) => ['paper', 'dataset', 'code'].includes(n.data.kind))
    } else if (filter === 'runs') {
      nodes = nodes.filter((n) => n.data.kind === 'experiment')
    } else if (filter === 'notes') {
      nodes = nodes.filter((n) => ['note', 'question', 'memory'].includes(n.data.kind))
    }
    if (query) {
      nodes = nodes.filter((n) =>
        [
          n.data.title,
          n.data.meta,
          n.data.source,
          n.data.agent,
          n.data.question,
          ...(n.data.tags ?? []),
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
          .includes(query),
      )
    }
    return [...nodes].sort((a, b) => {
      const ka = KIND_ORDER[a.data.kind] ?? 9
      const kb = KIND_ORDER[b.data.kind] ?? 9
      return ka === kb ? a.data.title.localeCompare(b.data.title) : ka - kb
    })
  }, [filter, query, state.nodes])

  const topicTitle = (id?: string) =>
    id ? state.nodes.find((n) => n.id === id)?.data.title ?? '—' : '—'

  const linkCount = (id: string) =>
    state.edges.filter((e) => e.source === id || e.target === id).length

  return (
    <div className="flex h-full flex-col bg-canvas">
      <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-line bg-[#0C0C0F] px-4 py-2.5">
        <div className="flex items-center gap-1">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={cx(
                'rounded-md px-2 py-1 text-[10px] font-medium transition-colors',
                filter === f.id
                  ? 'bg-white/[0.08] text-zinc-100'
                  : 'text-zinc-500 hover:bg-white/[0.035] hover:text-zinc-300',
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
        <span className="hidden h-4 w-px bg-line sm:block" />
        <span className="font-mono text-[8.5px] uppercase tracking-[0.12em] text-zinc-600">
          {rows.length} shown · {state.nodes.length} nodes · {state.edges.length} links
        </span>
        {query ? (
          <span className="inline-flex items-center gap-1 rounded border border-amber/25 bg-amber/[0.05] px-1.5 py-0.5 font-mono text-[8px] text-amber/80">
            filter “{state.search.trim()}”
            <button
              type="button"
              aria-label="Clear search filter"
              onClick={() => dispatch({ type: 'SET_SEARCH', q: '' })}
              className="hover:text-amber"
            >
              <X className="h-2.5 w-2.5" />
            </button>
          </span>
        ) : null}
        {pending.length ? (
          <span className="ml-auto inline-flex items-center gap-1 rounded border border-amber/25 bg-amber/[0.05] px-1.5 py-0.5 font-mono text-[8px] uppercase tracking-wider text-amber/80">
            <Sparkles className="h-2.5 w-2.5" />
            {pending.length} suggested link{pending.length === 1 ? '' : 's'}
          </span>
        ) : (
          <span className="ml-auto inline-flex items-center gap-1 font-mono text-[8px] text-zinc-600">
            <ListFilter className="h-2.5 w-2.5" />
            sorted by type
          </span>
        )}
      </div>

      <div className="thin-scroll min-h-0 flex-1 overflow-y-auto">
        {rows.length ? (
          <div className="min-w-0">
            <div className="sticky top-0 z-10 grid grid-cols-[minmax(0,1fr)_74px_126px_96px_44px_32px] items-center gap-2 border-b border-line bg-[#0A0A0D]/95 px-4 py-1.5 font-mono text-[7.5px] uppercase tracking-[0.13em] text-zinc-600 backdrop-blur">
              <span>Node</span>
              <span>Type</span>
              <span className="hidden xl:block">Topic</span>
              <span>Status</span>
              <span className="text-right">Links</span>
              <span />
            </div>
            <ul className="divide-y divide-line-soft">
              {rows.map((node) => (
                <Row
                  key={node.id}
                  node={node}
                  topic={topicTitle(node.data.topicId)}
                  links={linkCount(node.id)}
                  onOpen={() => onOpenNode(node.id)}
                />
              ))}
            </ul>
          </div>
        ) : (
          <div className="flex h-full min-h-[240px] flex-col items-center justify-center gap-2 px-6 text-center">
            <span className="grid h-9 w-9 place-items-center rounded-lg border border-line bg-white/[0.02]">
              <SearchX className="h-4 w-4 text-zinc-500" />
            </span>
            <p className="text-[13px] font-medium text-zinc-300">Nothing in this slice</p>
            <p className="max-w-[340px] text-[11.5px] leading-5 text-zinc-500">
              {query
                ? `No node matches “${state.search.trim()}” with the current filter.`
                : 'Run the demo journey or add a paper, dataset or note to fill this view.'}
            </p>
            <div className="mt-1 flex gap-1.5">
              {query ? (
                <Button
                  size="xs"
                  variant="outline"
                  onClick={() => dispatch({ type: 'SET_SEARCH', q: '' })}
                >
                  Clear search
                </Button>
              ) : null}
              <Button size="xs" variant="ghost" onClick={() => setFilter('all')}>
                Show all nodes
              </Button>
            </div>
          </div>
        )}

        {pending.length ? (
          <div className="border-t border-line bg-[#0B0B0E] px-4 py-3">
            <div className="flex items-center gap-2">
              <Sparkles className="h-3.5 w-3.5 text-amber" />
              <span className="font-mono text-[8.5px] uppercase tracking-[0.14em] text-amber/80">
                Review inbox · agent suggestions
              </span>
              <span className="font-mono text-[8px] text-zinc-600">
                accept, edit on canvas, or override the target
              </span>
            </div>
            <ul className="mt-2 space-y-1.5">
              {pending.map((s) => (
                <li
                  key={s.id}
                  className="flex flex-wrap items-center gap-2 rounded-md border border-amber/20 bg-amber/[0.025] px-2.5 py-1.5"
                >
                  <span className="rounded border border-amber/20 bg-amber/[0.06] px-1 py-[1px] font-mono text-[7px] uppercase tracking-wider text-amber/80">
                    {s.kind}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[10.5px] text-zinc-300">
                      {state.nodes.find((n) => n.id === s.source)?.data.title ?? s.source} →{' '}
                      {state.nodes.find((n) => n.id === s.target)?.data.title ?? s.target}
                    </span>
                    <span className="block truncate font-mono text-[8px] text-zinc-600">
                      {s.label} · {s.rationale}
                    </span>
                  </span>
                  <Button
                    size="xs"
                    variant="primary"
                    icon={Check}
                    className="h-6 px-2 text-[9.5px]"
                    onClick={() => dispatch({ type: 'ACCEPT_SUGGESTION', id: s.id })}
                  >
                    Accept
                  </Button>
                  <Button
                    size="xs"
                    variant="outline"
                    icon={Crosshair}
                    className="h-6 px-2 text-[9.5px]"
                    onClick={() => dispatch({ type: 'OPEN_OVERRIDE_MODAL', id: s.id })}
                  >
                    Override
                  </Button>
                  <Button
                    size="xs"
                    variant="ghost"
                    icon={X}
                    className="h-6 px-2 text-[9.5px] hover:text-rose"
                    onClick={() => dispatch({ type: 'REJECT_SUGGESTION', id: s.id })}
                  >
                    Reject
                  </Button>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
    </div>
  )
}

function Row({
  node,
  topic,
  links,
  onOpen,
}: {
  node: RGNode
  topic: string
  links: number
  onOpen: () => void
}) {
  const meta = KIND_META[node.data.kind]
  const Icon = meta.icon
  const a = ACCENTS[node.data.accent]
  const isBranch = Boolean(node.data.experiment?.baselineId) || node.data.kind === 'memory'

  return (
    <li
      className="group grid cursor-pointer grid-cols-[minmax(0,1fr)_74px_126px_96px_44px_32px] items-center gap-2 px-4 py-2 transition-colors hover:bg-white/[0.025]"
      onClick={onOpen}
    >
      <div className="flex min-w-0 items-center gap-2">
        <span className={cx('grid h-6 w-6 shrink-0 place-items-center rounded', a.bg, a.text)}>
          <Icon className="h-3 w-3" />
        </span>
        <div className="min-w-0">
          <p className="truncate text-[11px] font-medium leading-4 text-zinc-200">
            {node.data.title}
          </p>
          <p className="truncate font-mono text-[8px] text-zinc-600">
            {node.data.source ?? node.data.meta ?? node.data.agent ?? node.data.subtitle ?? '—'}
          </p>
        </div>
      </div>
      <span className="flex min-w-0 items-center gap-1 font-mono text-[8.5px] text-zinc-500">
        {node.data.kind === 'experiment' ? (
          <FlaskConical className="h-2.5 w-2.5 shrink-0 text-zinc-600" />
        ) : node.data.kind === 'memory' ? (
          <History className="h-2.5 w-2.5 shrink-0 text-zinc-600" />
        ) : null}
        <span className="truncate">{meta.label}</span>
      </span>
      <span className="hidden min-w-0 items-center gap-1 font-mono text-[8.5px] text-zinc-600 xl:flex">
        <span className={cx('h-1 w-1 shrink-0 rounded-full', a.dot)} />
        <span className="truncate">{topic}</span>
      </span>
      <span className="min-w-0">
        {node.data.status ? (
          <StatusPill status={node.data.status} className="max-w-full truncate" />
        ) : isBranch ? (
          <span className="inline-flex items-center gap-1 rounded border border-violet/20 bg-violet/[0.05] px-1.5 py-0.5 font-mono text-[7.5px] uppercase tracking-wider text-violet/80">
            <GitBranch className="h-2 w-2" />
            memory
          </span>
        ) : (
          <span className="font-mono text-[8px] text-zinc-600">—</span>
        )}
      </span>
      <span className="text-right font-mono text-[9px] tabular-nums text-zinc-500">{links}</span>
      <span className="grid place-items-center">
        <ArrowUpRight className="h-3.5 w-3.5 text-zinc-700 transition-colors group-hover:text-amber" />
      </span>
    </li>
  )
}
