import { useMemo, useState, type Dispatch } from 'react'
import { motion } from 'framer-motion'
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  ChevronRight,
  Circle,
  Clock3,
  FlaskConical,
  GitBranch,
  History,
  Info,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Terminal,
  Trash2,
  Wrench,
  X,
  XCircle,
} from 'lucide-react'
import type { ExperimentSpec, MemoryEvent, RGNode, WorkspaceState } from '../types'
import type { WorkspaceAction } from '../state/reducer'
import {
  ACCENTS,
  Button,
  EmptyState,
  IconButton,
  KIND_META,
  MEMORY_META,
  MiniMeter,
  SectionLabel,
  StatusPill,
  cx,
} from './ui/primitives'

type Props = {
  state: WorkspaceState
  dispatch: Dispatch<WorkspaceAction>
}

const TABS = [
  { id: 'experiment', label: 'Experiment', icon: FlaskConical },
  { id: 'console', label: 'Console', icon: Terminal },
  { id: 'memory', label: 'Memory', icon: History },
] as const

export default function BottomDrawer({ state, dispatch }: Props) {
  const expNode = state.nodes.find((n) => n.id === state.expId)
  const expSpec = expNode?.data.experiment
  const counts: Record<(typeof TABS)[number]['id'], number> = {
    experiment: expSpec ? 1 : 0,
    console: state.logs.length,
    memory: state.memories.length,
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 12 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      className="relative z-30 flex h-[300px] shrink-0 flex-col border-t border-line bg-[#0B0B0E] xl:h-[312px]"
      aria-label="Workspace drawer"
    >
      <div className="flex h-10 shrink-0 items-center gap-1 border-b border-line px-2.5">
        {TABS.map(({ id, label, icon: Icon }) => {
          const active = state.drawer.tab === id
          return (
            <button
              key={id}
              type="button"
              onClick={() => dispatch({ type: 'SET_TAB', tab: id })}
              className={cx(
                'relative inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-[10.5px] font-medium transition-colors',
                active
                  ? 'bg-white/[0.07] text-zinc-100'
                  : 'text-zinc-500 hover:bg-white/[0.035] hover:text-zinc-300',
              )}
              aria-pressed={active}
            >
              <Icon className="h-3 w-3" />
              <span className="hidden sm:inline">{label}</span>
              {counts[id] ? (
                <span
                  className={cx(
                    'rounded px-1 py-[1px] font-mono text-[8px]',
                    active ? 'bg-black/40 text-zinc-400' : 'bg-white/[0.05] text-zinc-600',
                  )}
                >
                  {counts[id]}
                </span>
              ) : null}
              {active ? (
                <span className="absolute inset-x-2 -bottom-[5px] h-px bg-amber/70" />
              ) : null}
            </button>
          )
        })}

        <span className="ml-auto hidden items-center gap-1 rounded-full border border-amber/20 bg-amber/[0.05] px-2 py-[2px] font-mono text-[8px] uppercase tracking-[0.12em] text-amber/80 sm:flex">
          <span className="h-1 w-1 rounded-full bg-amber" />
          simulated
        </span>
        <span className="mx-1 hidden h-4 w-px bg-line sm:block" />
        <IconButton
          icon={X}
          label="Close drawer"
          onClick={() => dispatch({ type: 'CLOSE_DRAWER' })}
        />
      </div>

      <div className="min-h-0 flex-1">
        {state.drawer.tab === 'experiment' ? (
          expNode && expSpec ? (
            <ExperimentTab state={state} dispatch={dispatch} node={expNode} spec={expSpec} />
          ) : (
            <EmptyState
              icon={FlaskConical}
              title="No run selected"
              body="Open a run node on the canvas or start a scoped reproduction. Its environment, metrics and what-if branches appear here."
              action={
                <div className="flex items-center gap-1.5">
                  <Button
                    size="xs"
                    variant="outline"
                    icon={History}
                    onClick={() => dispatch({ type: 'SET_TAB', tab: 'memory' })}
                  >
                    Open memory
                  </Button>
                  <Button
                    size="xs"
                    variant="ghost"
                    onClick={() => dispatch({ type: 'CLOSE_DRAWER' })}
                  >
                    Back to graph
                  </Button>
                </div>
              }
            />
          )
        ) : state.drawer.tab === 'console' ? (
          <ConsoleTab state={state} dispatch={dispatch} />
        ) : (
          <MemoryTab state={state} dispatch={dispatch} />
        )}
      </div>
    </motion.section>
  )
}

/* ------------------------------------------------------------------ *
 * Experiment
 * ------------------------------------------------------------------ */

function ExperimentTab({
  state,
  dispatch,
  node,
  spec,
}: {
  state: WorkspaceState
  dispatch: Dispatch<WorkspaceAction>
  node: RGNode
  spec: ExperimentSpec
}) {
  const baseline = spec.baselineId
    ? state.nodes.find((n) => n.id === spec.baselineId)
    : undefined
  const running = spec.status === 'running'
  const fixApproved = Boolean(spec.fix?.approved)
  const canRerun = fixApproved && !running && spec.status !== 'success'
  const isBranch = Boolean(spec.whatIf || spec.baselineId)
  const hasBaselineMetrics = Boolean(baseline?.data.experiment?.metrics.length)

  return (
    <div className="flex h-full flex-col">
      <div className="flex shrink-0 items-start gap-2.5 border-b border-line-soft px-3 py-2.5">
        <span
          className={cx(
            'mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-md',
            ACCENTS[node.data.accent].bg,
            ACCENTS[node.data.accent].text,
          )}
        >
          <FlaskConical className="h-3.5 w-3.5" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <h2 className="truncate text-[12px] font-semibold tracking-[-0.01em] text-zinc-100">
              {node.data.title}
            </h2>
            <StatusPill status={node.data.status ?? 'running'} />
            {isBranch ? (
              <span className="inline-flex items-center gap-1 rounded border border-cyan/25 bg-cyan/[0.06] px-1.5 py-[1px] font-mono text-[7.5px] uppercase tracking-wider text-cyan">
                <GitBranch className="h-2 w-2" />
                what-if
              </span>
            ) : null}
          </div>
          <p className="mt-0.5 flex items-center gap-1 truncate font-mono text-[8.5px] text-zinc-500">
            <span className="truncate">{spec.scope}</span>
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {baseline ? (
            <Button
              size="xs"
              variant="ghost"
              icon={ArrowUpRight}
              className="h-6 px-2 text-[10px]"
              onClick={() => dispatch({ type: 'OPEN_EXPERIMENT', id: baseline.id })}
            >
              Baseline
            </Button>
          ) : null}
          {canRerun ? (
            <Button
              size="xs"
              variant="primary"
              icon={RotateCcw}
              className="h-6 px-2 text-[10px]"
              onClick={() => dispatch({ type: 'RERUN_FIXED', id: node.id })}
            >
              Re-run with fix
            </Button>
          ) : null}
        </div>
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-[minmax(250px,0.88fr)_1.12fr]">
        {/* environment + fix + logs */}
        <div className="thin-scroll min-h-0 space-y-3 overflow-y-auto border-r border-line-soft p-3">
          <div>
            <div className="flex items-center justify-between">
              <SectionLabel>Environment</SectionLabel>
              <span className="font-mono text-[8px] text-zinc-600">
                seed {spec.seed} · {spec.env.filter((s) => s.state === 'done' || s.state === 'fixed').length}/
                {spec.env.length} steps
              </span>
            </div>
            <ol className="mt-1.5 space-y-1">
              {spec.env.map((step, i) => {
                const Icon =
                  step.state === 'done'
                    ? CheckCircle2
                    : step.state === 'fixed'
                      ? Wrench
                      : step.state === 'failed'
                        ? XCircle
                        : step.state === 'active'
                          ? Loader2
                          : Circle
                const tone =
                  step.state === 'done'
                    ? 'text-emerald'
                    : step.state === 'fixed'
                      ? 'text-amber'
                      : step.state === 'failed'
                        ? 'text-rose'
                        : step.state === 'active'
                          ? 'text-blue'
                          : 'text-zinc-600'
                return (
                  <li key={`${step.label}-${i}`} className="flex items-start gap-2 rounded px-1 py-0.5">
                    <Icon
                      className={cx(
                        'mt-[2px] h-3 w-3 shrink-0',
                        tone,
                        step.state === 'active' && 'animate-spin',
                      )}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[10px] leading-4 text-zinc-300">{step.label}</p>
                      {step.detail ? (
                        <p className="truncate font-mono text-[8px] text-zinc-600">{step.detail}</p>
                      ) : null}
                    </div>
                    <span className="shrink-0 font-mono text-[8px] text-zinc-600">
                      {step.time ?? '—'}
                    </span>
                  </li>
                )
              })}
            </ol>
          </div>

          {spec.fix ? (
            <div
              className={cx(
                'rounded-md border p-2',
                fixApproved
                  ? 'border-emerald/20 bg-emerald/[0.04]'
                  : 'border-amber/25 bg-amber/[0.045]',
              )}
            >
              <div className="flex items-center gap-1.5">
                <Wrench
                  className={cx('h-3 w-3', fixApproved ? 'text-emerald' : 'text-amber')}
                />
                <span
                  className={cx(
                    'font-mono text-[8px] uppercase tracking-[0.13em]',
                    fixApproved ? 'text-emerald/80' : 'text-amber/80',
                  )}
                >
                  {fixApproved ? 'fix verified' : 'fix proposed · needs approval'}
                </span>
              </div>
              <p className="mt-1 text-[10.5px] font-medium text-zinc-200">{spec.fix.title}</p>
              <p className="mt-0.5 text-[9.5px] leading-4 text-zinc-500">{spec.fix.detail}</p>
              {!fixApproved ? (
                <Button
                  size="xs"
                  variant="primary"
                  className="mt-2 h-6 px-2 text-[10px]"
                  onClick={() => dispatch({ type: 'APPROVE_EXPERIMENT_FIX', id: node.id })}
                >
                  Approve fix
                </Button>
              ) : canRerun ? (
                <Button
                  size="xs"
                  variant="outline"
                  icon={RotateCcw}
                  className="mt-2 h-6 px-2 text-[10px]"
                  onClick={() => dispatch({ type: 'RERUN_FIXED', id: node.id })}
                >
                  Re-run fixed environment
                </Button>
              ) : (
                <p className="mt-1.5 font-mono text-[8px] text-emerald/70">
                  patch applied · {spec.status === 'success' ? 'metrics captured' : 'ready'}
                </p>
              )}
            </div>
          ) : spec.status === 'failed' ? (
            <div className="rounded-md border border-rose/20 bg-rose/[0.04] p-2">
              <div className="flex items-center gap-1.5 text-rose">
                <AlertTriangle className="h-3 w-3" />
                <span className="font-mono text-[8px] uppercase tracking-[0.13em]">
                  failed · no metrics written
                </span>
              </div>
              <p className="mt-1 text-[9.5px] leading-4 text-zinc-500">
                Ask the Debugger for a cause, or branch a what-if from this run to test a
                different configuration.
              </p>
            </div>
          ) : null}

          <div>
            <div className="flex items-center justify-between">
              <SectionLabel>Run log</SectionLabel>
              <span className="font-mono text-[8px] text-zinc-600">illustrative</span>
            </div>
            <div className="thin-scroll mt-1 max-h-[104px] overflow-y-auto rounded-md border border-line bg-black/30 p-2">
              {spec.logs.length ? (
                spec.logs.slice(-9).map((line, i) => (
                  <p
                    key={`${line}-${i}`}
                    className="flex gap-1 font-mono text-[8.5px] leading-4 text-zinc-500"
                  >
                    <span className="shrink-0 text-zinc-700">›</span>
                    <span className="min-w-0">{line}</span>
                  </p>
                ))
              ) : (
                <p className="font-mono text-[8.5px] text-zinc-600">waiting for the runner…</p>
              )}
            </div>
          </div>
        </div>

        {/* metrics + what-if */}
        <div className="thin-scroll min-h-0 space-y-3 overflow-y-auto p-3">
          <div>
            <div className="flex items-center justify-between">
              <SectionLabel>Metrics · simulated</SectionLabel>
              <span className="font-mono text-[8px] text-zinc-600">
                {spec.finishedAt ? `finished ${spec.finishedAt}` : 'streaming'}
              </span>
            </div>

            {running ? (
              <div className="mt-1.5 space-y-1.5 rounded-md border border-blue/20 bg-blue/[0.035] p-2.5">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="flex items-center gap-2">
                    <span className="w-24 truncate font-mono text-[8.5px] text-zinc-500">
                      {spec.env[i]?.label ?? 'step'}
                    </span>
                    <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/[0.05]">
                      <div
                        className="h-full w-2/5 animate-shimmer rounded-full bg-gradient-to-r from-transparent via-blue/60 to-transparent bg-[length:200%_100%]"
                        style={{ animationDelay: `${i * 0.14}s` }}
                      />
                    </div>
                  </div>
                ))}
                <p className="pt-1 font-mono text-[8px] text-blue/80">
                  run in progress · approximate values appear when it finishes
                </p>
              </div>
            ) : spec.metrics.length ? (
              <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                {spec.metrics.map((m) => {
                  const accent =
                    spec.status === 'failed' ? 'rose' : spec.status === 'branch' ? 'cyan' : 'emerald'
                  return (
                    <div
                      key={m.label}
                      className="rounded-md border border-line bg-white/[0.018] p-2"
                      title={m.hint}
                    >
                      <div className="flex items-baseline justify-between gap-1">
                        <span className="truncate text-[8.5px] text-zinc-500">{m.label}</span>
                        <span className="shrink-0 font-mono text-[11px] tabular-nums text-zinc-100">
                          {m.value}
                        </span>
                      </div>
                      <MiniMeter pct={m.pct} accent={accent} className="mt-1" />
                      {m.delta ? (
                        <p
                          className={cx(
                            'mt-1 truncate font-mono text-[8px]',
                            m.good ? 'text-emerald/75' : 'text-zinc-600',
                          )}
                        >
                          {m.delta}
                        </p>
                      ) : (
                        <p className="mt-1 font-mono text-[8px] text-zinc-700">no delta recorded</p>
                      )}
                    </div>
                  )
                })}
              </div>
            ) : (
              <div className="mt-1.5 rounded-md border border-line bg-white/[0.015] p-2.5 text-[9.5px] leading-4 text-zinc-500">
                No metrics were written for this run. The graph deliberately keeps the failure
                state rather than inventing numbers.
              </div>
            )}
          </div>

          {isBranch && baseline && hasBaselineMetrics ? (
            <div>
              <div className="flex items-center justify-between">
                <SectionLabel>Baseline vs branch</SectionLabel>
                <span className="font-mono text-[8px] text-zinc-600">relative · simulated</span>
              </div>
              <div className="mt-1.5 overflow-hidden rounded-md border border-line">
                <div className="grid grid-cols-[1.15fr_0.85fr_0.85fr] gap-2 border-b border-line-soft bg-white/[0.025] px-2 py-1 font-mono text-[7.5px] uppercase tracking-wider text-zinc-600">
                  <span>metric</span>
                  <span className="truncate text-right">{baseline.data.title.slice(0, 16)}</span>
                  <span className="truncate text-right">{node.data.title.slice(0, 16)}</span>
                </div>
                {spec.metrics.slice(0, 4).map((m, i) => {
                  const baseMetric = baseline.data.experiment?.metrics[i]
                  return (
                    <div
                      key={m.label}
                      className="grid grid-cols-[1.15fr_0.85fr_0.85fr] items-center gap-2 border-b border-line-soft px-2 py-1 last:border-0"
                    >
                      <span className="truncate text-[9px] text-zinc-500">{m.label}</span>
                      <span className="text-right font-mono text-[9px] tabular-nums text-zinc-500">
                        {baseMetric?.value ?? '—'}
                      </span>
                      <span className="text-right font-mono text-[9px] tabular-nums text-cyan">
                        {m.value}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>
          ) : null}

          <div className="rounded-md border border-line bg-white/[0.015] p-2.5">
            <div className="flex items-center gap-1.5">
              <Sparkles className="h-3 w-3 text-cyan" />
              <SectionLabel className="!text-zinc-400">What if…</SectionLabel>
              <span className="ml-auto font-mono text-[8px] text-zinc-600">branches a linked run</span>
            </div>
            <div className="mt-1.5 flex items-center gap-1.5">
              <input
                value={state.whatIf}
                onChange={(e) => dispatch({ type: 'SET_WHATIF', text: e.target.value })}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && state.whatIf.trim()) {
                    dispatch({ type: 'RUN_BRANCH', baselineId: node.id, whatIf: state.whatIf })
                  }
                }}
                placeholder="rank 4 instead of 8, same seed…"
                aria-label="What-if prompt"
                className="h-7 min-w-0 flex-1 rounded border border-line bg-black/40 px-2 text-[10px] text-zinc-200 outline-none transition-colors focus:border-cyan/50"
              />
              <Button
                size="xs"
                variant="outline"
                icon={GitBranch}
                className="h-7 shrink-0 px-2 text-[10px] hover:border-cyan/50 hover:text-cyan"
                disabled={!state.whatIf.trim()}
                onClick={() =>
                  dispatch({ type: 'RUN_BRANCH', baselineId: node.id, whatIf: state.whatIf })
                }
              >
                Run
              </Button>
            </div>
            <div className="mt-1.5 flex flex-wrap gap-1">
              {['rank 4 instead of 8', 'double the epochs', 'rank 16, same budget'].map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => dispatch({ type: 'SET_WHATIF', text: p })}
                  className="rounded border border-line bg-white/[0.02] px-1.5 py-0.5 font-mono text-[8px] text-zinc-500 transition-colors hover:border-cyan/40 hover:text-cyan"
                >
                  {p}
                </button>
              ))}
            </div>
            <p className="mt-1.5 font-mono text-[8px] leading-3.5 text-zinc-700">
              Clone env + seed, change one variable, write a linked comparison node. All metrics
              simulated.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ *
 * Console
 * ------------------------------------------------------------------ */

const LEVEL_META: Record<
  string,
  { label: string; text: string; bg: string }
> = {
  info: { label: 'info', text: 'text-zinc-400', bg: 'bg-white/[0.06]' },
  ok: { label: 'ok', text: 'text-emerald', bg: 'bg-emerald/10' },
  warn: { label: 'warn', text: 'text-amber', bg: 'bg-amber/10' },
  error: { label: 'error', text: 'text-rose', bg: 'bg-rose/10' },
  agent: { label: 'agent', text: 'text-violet', bg: 'bg-violet/10' },
  human: { label: 'human', text: 'text-cyan', bg: 'bg-cyan/10' },
}

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'agent', label: 'Agents' },
  { id: 'human', label: 'Human' },
  { id: 'problem', label: 'Warnings + errors' },
] as const

function ConsoleTab({ state, dispatch }: Props) {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]['id']>('all')
  const filtered = useMemo(() => {
    const rows = [...state.logs].reverse()
    if (filter === 'agent') return rows.filter((l) => l.agent || l.level === 'agent')
    if (filter === 'human') return rows.filter((l) => l.level === 'human')
    if (filter === 'problem') return rows.filter((l) => l.level === 'warn' || l.level === 'error')
    return rows
  }, [state.logs, filter])

  return (
    <div className="flex h-full flex-col">
      <div className="flex shrink-0 items-center gap-1 border-b border-line-soft px-3 py-1.5">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            className={cx(
              'rounded px-1.5 py-0.5 font-mono text-[8.5px] uppercase tracking-wider transition-colors',
              filter === f.id
                ? 'bg-white/[0.07] text-zinc-200'
                : 'text-zinc-600 hover:text-zinc-300',
            )}
          >
            {f.label}
          </button>
        ))}
        <span className="ml-auto font-mono text-[8px] text-zinc-600">
          {filtered.length} line{filtered.length === 1 ? '' : 's'} · newest first
        </span>
        <Button
          size="xs"
          variant="ghost"
          icon={Trash2}
          className="h-6 px-2 text-[9px]"
          onClick={() => dispatch({ type: 'CLEAR_LOGS' })}
        >
          Clear
        </Button>
      </div>

      <div className="thin-scroll min-h-0 flex-1 overflow-y-auto">
        {filtered.length ? (
          <ul className="divide-y divide-line-soft">
            {filtered.map((line, i) => {
              const meta = LEVEL_META[line.level] ?? LEVEL_META.info
              return (
                <li
                  key={line.id}
                  className={cx(
                    'flex items-baseline gap-2 px-3 py-[5px] font-mono text-[9px] leading-4',
                    i === 0 && 'bg-white/[0.018]',
                  )}
                >
                  <span className="w-[52px] shrink-0 tabular-nums text-zinc-600">{line.time}</span>
                  <span
                    className={cx(
                      'w-[38px] shrink-0 rounded px-1 text-center text-[7.5px] uppercase tracking-wider',
                      meta.bg,
                      meta.text,
                    )}
                  >
                    {meta.label}
                  </span>
                  <span className="w-[104px] shrink-0 truncate text-zinc-500">
                    {line.agent ?? 'workspace'}
                  </span>
                  <span className="min-w-0 flex-1 text-zinc-400">{line.text}</span>
                </li>
              )
            })}
          </ul>
        ) : (
          <EmptyState
            icon={Terminal}
            title="Console is empty"
            body="Agent logs, human decisions and run events will stream here. Clear is safe — memories are separate."
            action={
              <Button size="xs" variant="outline" onClick={() => setFilter('all')}>
                Show all lines
              </Button>
            }
          />
        )}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ *
 * Memory timeline
 * ------------------------------------------------------------------ */

function MemoryTab({ state, dispatch }: Props) {
  const counts = useMemo(() => {
    const base: Record<string, number> = {
      success: 0,
      failure: 0,
      fix: 0,
      decision: 0,
      checkpoint: 0,
    }
    state.memories.forEach((m) => {
      base[m.kind] = (base[m.kind] ?? 0) + 1
    })
    return base
  }, [state.memories])

  const replay = (memory: MemoryEvent) => {
    if (!memory.nodeId) return
    dispatch({ type: 'HIGHLIGHT', id: memory.nodeId })
    dispatch({ type: 'SELECT_NODE', id: memory.nodeId })
    dispatch({ type: 'SET_VIEW', view: 'graph' })
    dispatch({ type: 'CLOSE_DRAWER' })
    dispatch({
      type: 'TOAST',
      toast: {
        tone: 'info',
        title: 'Replaying memory',
        detail: `${memory.title} · highlighted on the graph`,
      },
    })
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex shrink-0 flex-wrap items-center gap-1.5 border-b border-line-soft px-3 py-1.5">
        {(Object.keys(MEMORY_META) as Array<keyof typeof MEMORY_META>).map((kind) => {
          const meta = MEMORY_META[kind]
          const a = ACCENTS[meta.accent]
          const Icon = meta.icon
          return (
            <span
              key={kind}
              className={cx(
                'inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[8px]',
                a.border,
                a.bg,
                a.text,
              )}
            >
              <Icon className="h-2.5 w-2.5" />
              {meta.label}
              <span className="opacity-70">{counts[kind] ?? 0}</span>
            </span>
          )
        })}
        <span className="ml-auto flex items-center gap-1 font-mono text-[8px] text-zinc-600">
          <Info className="h-2.5 w-2.5" />
          every success, failure and fix is kept
        </span>
      </div>

      <div className="thin-scroll min-h-0 flex-1 overflow-y-auto px-3 py-2">
        {state.memories.length ? (
          <ol className="relative space-y-0.5">
            <span className="pointer-events-none absolute bottom-2 left-[7px] top-2 w-px bg-line" />
            {[...state.memories].reverse().map((memory, idx) => {
              const meta = MEMORY_META[memory.kind] ?? MEMORY_META.decision
              const a = ACCENTS[meta.accent]
              const Icon = meta.icon
              const source = memory.nodeId
                ? state.nodes.find((n) => n.id === memory.nodeId)
                : undefined
              return (
                <li key={memory.id} className="relative flex gap-2 py-1">
                  <span
                    className={cx(
                      'relative z-10 mt-1 grid h-3.5 w-3.5 shrink-0 place-items-center rounded-full border border-[#0B0B0E]',
                      a.bg,
                    )}
                  >
                    <Icon className={cx('h-2 w-2', a.text)} />
                  </span>
                  <div className="min-w-0 flex-1 rounded-md border border-transparent px-1 py-0.5 transition-colors hover:border-line hover:bg-white/[0.02]">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-[8px] tabular-nums text-zinc-600">
                        {memory.time}
                      </span>
                      <span className={cx('font-mono text-[7.5px] uppercase tracking-wider', a.text)}>
                        {meta.label}
                      </span>
                      {memory.step ? (
                        <span className="rounded bg-white/[0.04] px-1 font-mono text-[7px] text-zinc-600">
                          step {memory.step}/6
                        </span>
                      ) : null}
                      {idx === 0 ? (
                        <span className="rounded border border-emerald/20 bg-emerald/[0.06] px-1 font-mono text-[7px] uppercase tracking-wider text-emerald/80">
                          latest
                        </span>
                      ) : null}
                      <span className="ml-auto truncate font-mono text-[7.5px] text-zinc-600">
                        {memory.agent ?? 'workspace'}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[10.5px] font-medium leading-4 text-zinc-200">
                      {memory.title}
                    </p>
                    <p className="mt-0.5 line-clamp-2 text-[9.5px] leading-4 text-zinc-500">
                      {memory.detail}
                    </p>
                    <div className="mt-0.5 flex items-center gap-1.5">
                      {source ? (
                        <span className="inline-flex min-w-0 items-center gap-1 font-mono text-[7.5px] text-zinc-600">
                          <ChevronRight className="h-2 w-2" />
                          <span className="truncate">{source.data.title}</span>
                        </span>
                      ) : null}
                      <button
                        type="button"
                        disabled={!memory.nodeId}
                        onClick={() => replay(memory)}
                        className="ml-auto inline-flex items-center gap-1 rounded px-1 py-0.5 font-mono text-[7.5px] uppercase tracking-wider text-zinc-600 transition-colors hover:bg-white/[0.05] hover:text-amber disabled:opacity-30"
                      >
                        <Play className="h-2 w-2" />
                        replay
                      </button>
                    </div>
                  </div>
                </li>
              )
            })}
          </ol>
        ) : (
          <EmptyState
            icon={History}
            title="No memories yet"
            body="Successes, failures, fixes and human decisions are written here automatically — and stay even when nodes are removed."
          />
        )}
      </div>
    </div>
  )
}
