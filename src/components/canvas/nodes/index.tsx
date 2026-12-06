import { motion } from 'framer-motion'
import type { NodeProps } from '@xyflow/react'
import { Handle, Position } from '@xyflow/react'
import {
  AlertTriangle,
  ChevronRight,
  Clock3,
  ExternalLink,
  FlaskConical,
  Sparkles,
  Wrench,
} from 'lucide-react'
import type { RGNode } from '../../../types'
import {
  ACCENTS,
  KIND_META,
  MEMORY_META,
  MiniMeter,
  StatusPill,
  cx,
} from '../../ui/primitives'

const spring = { type: 'spring', stiffness: 320, damping: 30, mass: 0.7 } as const

function Handles({ variant = 'both' }: { variant?: 'both' | 'target' | 'source' }) {
  return (
    <>
      {variant !== 'source' ? (
        <Handle type="target" position={Position.Left} id="in" className="!-left-[5px]" />
      ) : null}
      {variant !== 'target' ? (
        <Handle type="source" position={Position.Right} id="out" className="!-right-[5px]" />
      ) : null}
    </>
  )
}

function nodeShellClasses(data: RGNode['data'], selected: boolean) {
  return cx(
    'relative rounded-lg border bg-[#131316]/96 shadow-card transition-[border-color,box-shadow,opacity] duration-200',
    selected
      ? 'border-amber/60 ring-1 ring-amber/25'
      : data.emphasis === 'suggested'
        ? 'border-amber/35'
        : 'border-line hover:border-zinc-600',
    data.highlighted &&
      'border-amber/50 shadow-[0_0_0_1px_rgba(251,191,36,0.35),0_0_34px_-10px_rgba(251,191,36,0.45)]',
    data.dimmed && 'opacity-[0.18] saturate-50',
  )
}

/* ------------------------------------------------------------------ *
 * Papers, datasets, code, notes
 * ------------------------------------------------------------------ */

export function StandardNode({ data, selected }: NodeProps<RGNode>) {
  const meta = KIND_META[data.kind]
  const Icon = meta.icon
  const a = ACCENTS[data.accent]
  const isPaper = data.kind === 'paper'
  const showAbstract = data.kind === 'note' && !!data.note

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.965, y: 8 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={spring}
      className={nodeShellClasses(data, selected)}
    >
      <Handles />
      <div className="p-3">
        <div className="flex items-center gap-1.5">
          <span className={cx('grid h-[18px] w-[18px] place-items-center rounded', a.bg, a.text)}>
            <Icon className="h-[10px] w-[10px]" strokeWidth={2} />
          </span>
          <span className="font-mono text-[8px] uppercase tracking-[0.13em] text-zinc-500">
            {meta.label}
          </span>
          {data.year ? (
            <span className="font-mono text-[8px] text-zinc-600">· {data.year}</span>
          ) : null}
          <span className="ml-auto flex items-center gap-1.5">
            {data.status ? <StatusPill status={data.status} dotOnly /> : null}
          </span>
        </div>

        <h3 className="mt-2 line-clamp-2 text-[11.5px] font-medium leading-[1.32] tracking-[-0.008em] text-zinc-100">
          {data.title}
        </h3>

        <div className="mt-1.5 flex min-w-0 items-center gap-1 font-mono text-[8.5px] text-zinc-500">
          {data.sourceHref ? (
            <a
              href={data.sourceHref}
              target="_blank"
              rel="noreferrer"
              draggable={false}
              className="flex min-w-0 items-center gap-1 truncate transition-colors hover:text-amber"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => e.stopPropagation()}
              title="Open source"
            >
              <span className="truncate">{data.source ?? data.meta}</span>
              <ExternalLink className="h-2 w-2 shrink-0 opacity-60" />
            </a>
          ) : (
            <span className="truncate">{data.meta}</span>
          )}
        </div>

        {showAbstract ? (
          <p className="mt-1.5 line-clamp-2 text-[9.5px] leading-[1.5] text-zinc-500">
            {data.note}
          </p>
        ) : (
          <div className="mt-2 flex flex-wrap gap-1">
            {(data.tags ?? []).slice(0, 3).map((t) => (
              <span
                key={t}
                className="rounded border border-white/[0.07] bg-white/[0.025] px-1.5 py-[2px] font-mono text-[7.5px] text-zinc-500"
              >
                {t}
              </span>
            ))}
          </div>
        )}

        <div className="mt-2.5 flex items-center gap-1.5 border-t border-line-soft pt-2">
          <span
            className={cx(
              'grid h-3.5 w-3.5 place-items-center rounded-full font-mono text-[6px] font-bold',
              a.bg,
              a.text,
            )}
          >
            {data.agent ? data.agent.slice(0, 2).toUpperCase() : 'RG'}
          </span>
          <span className="min-w-0 flex-1 truncate text-[8.5px] text-zinc-500">
            {data.agent ?? 'Researcher'}
          </span>
          {data.kind === 'paper' && data.meta ? (
            <span className="font-mono text-[7.5px] text-zinc-600">{data.venue ?? ''}</span>
          ) : null}
          <ChevronRight className="h-2.5 w-2.5 text-zinc-700" />
        </div>
      </div>
    </motion.div>
  )
}

/* ------------------------------------------------------------------ *
 * Research question
 * ------------------------------------------------------------------ */

export function QuestionNode({ data, selected }: NodeProps<RGNode>) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.97, y: -6 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={spring}
      className={cx(
        'relative rounded-xl border bg-[#121110]/95 p-3.5 shadow-card transition-all duration-200',
        selected
          ? 'border-amber/60 ring-1 ring-amber/25'
          : data.highlighted
            ? 'border-amber/50 shadow-[0_0_40px_-12px_rgba(251,191,36,0.5)]'
            : 'border-amber/25 hover:border-amber/45',
        data.dimmed && 'opacity-[0.18] saturate-50',
      )}
    >
      <Handles />
      <div
        className="pointer-events-none absolute inset-0 rounded-xl"
        style={{
          background:
            'radial-gradient(100% 140% at 0% 0%, rgba(251,191,36,0.07), transparent 58%)',
        }}
      />
      <div className="relative flex items-center gap-2">
        <span className="grid h-4 w-4 place-items-center rounded bg-amber/12 text-amber">
          <Sparkles className="h-2.5 w-2.5" strokeWidth={2} />
        </span>
        <span className="font-mono text-[8px] uppercase tracking-[0.16em] text-amber/80">
          Research question
        </span>
        <span className="ml-auto flex items-center gap-1 font-mono text-[8px] text-zinc-600">
          <span className={cx('h-1 w-1 rounded-full', data.status === 'success' ? 'bg-emerald' : 'bg-amber animate-pulse')} />
          {data.status === 'success' ? 'answered' : 'open'}
        </span>
      </div>
      <p className="relative mt-2 text-balance text-[13px] font-medium leading-[1.35] tracking-[-0.01em] text-zinc-100">
        {data.question ?? data.title}
      </p>
      <div className="relative mt-2 flex items-center gap-2">
        <span className="truncate font-mono text-[8.5px] text-zinc-500">{data.scope}</span>
        <span className="ml-auto shrink-0 rounded border border-amber/20 bg-amber/[0.05] px-1.5 py-0.5 font-mono text-[7.5px] uppercase tracking-wider text-amber/70">
          seeded by you
        </span>
      </div>
    </motion.div>
  )
}

/* ------------------------------------------------------------------ *
 * Experiment
 * ------------------------------------------------------------------ */

export function ExperimentNode({ data, selected }: NodeProps<RGNode>) {
  const spec = data.experiment
  const a = ACCENTS[data.accent]
  const running = data.status === 'running'
  const metrics = spec?.metrics ?? []
  const fixReady = spec?.fix && !spec.fix.approved

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.955, y: 10 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={spring}
      className={nodeShellClasses(data, selected)}
    >
      <Handles />
      <div className="p-3">
        <div className="flex items-center gap-1.5">
          <span className={cx('grid h-[18px] w-[18px] place-items-center rounded', a.bg, a.text)}>
            <FlaskConical className="h-[10px] w-[10px]" strokeWidth={2} />
          </span>
          <span className="font-mono text-[8px] uppercase tracking-[0.13em] text-zinc-500">
            experiment
          </span>
          <span className="rounded border border-white/10 bg-white/[0.03] px-1 py-[1px] font-mono text-[6.5px] uppercase tracking-[0.1em] text-zinc-500">
            sim
          </span>
          {data.status ? <span className="ml-auto"><StatusPill status={data.status} /></span> : null}
        </div>

        <h3 className="mt-2 line-clamp-2 text-[11px] font-medium leading-[1.3] text-zinc-100">
          {data.title}
        </h3>

        {metrics.length && !running ? (
          <div className="mt-2 space-y-1.5">
            {metrics.slice(0, 3).map((m) => (
              <div key={m.label}>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="truncate text-[8.5px] text-zinc-500">{m.label}</span>
                  <span className="shrink-0 font-mono text-[9.5px] tabular-nums text-zinc-200">
                    {m.value}
                  </span>
                </div>
                <MiniMeter
                  pct={m.pct}
                  accent={data.status === 'failed' ? 'rose' : data.status === 'branch' ? 'cyan' : 'emerald'}
                  className="mt-0.5"
                />
                {m.delta ? (
                  <p className={cx('mt-0.5 truncate font-mono text-[7px]', m.good ? 'text-emerald/70' : 'text-zinc-600')}>
                    {m.delta}
                  </p>
                ) : null}
              </div>
            ))}
          </div>
        ) : running ? (
          <div className="mt-2 space-y-1.5">
            {[0, 1, 2].map((i) => (
              <div key={i} className="overflow-hidden rounded-sm bg-white/[0.05]">
                <div
                  className="h-[3px] w-[40%] animate-shimmer rounded-sm bg-gradient-to-r from-transparent via-blue/60 to-transparent bg-[length:200%_100%]"
                  style={{ animationDelay: `${i * 0.16}s` }}
                />
              </div>
            ))}
            <p className="font-mono text-[7.5px] text-blue/80">streaming metrics…</p>
          </div>
        ) : (
          <div className="mt-2 rounded border border-rose/20 bg-rose/[0.05] px-2 py-1.5">
            <div className="flex items-center gap-1 text-[8.5px] text-rose">
              <AlertTriangle className="h-2.5 w-2.5" />
              run failed · no metrics
            </div>
            {spec?.fix ? (
              <p className="mt-1 line-clamp-2 font-mono text-[7.5px] leading-3 text-zinc-500">
                {spec.fix.approved ? 'fix approved' : 'fix proposed'} · {spec.fix.title}
              </p>
            ) : null}
          </div>
        )}

        <div className="mt-2 flex items-center gap-1.5 border-t border-line-soft pt-1.5 font-mono text-[7.5px] text-zinc-600">
          <Clock3 className="h-2.5 w-2.5" />
          <span className="truncate">{data.meta ?? `seed ${spec?.seed ?? 42}`}</span>
          {fixReady ? (
            <span className="ml-auto flex shrink-0 items-center gap-1 rounded border border-amber/25 bg-amber/[0.06] px-1 py-[1px] text-amber/80">
              <Wrench className="h-2 w-2" />
              fix ready
            </span>
          ) : (
            <ChevronRight className="ml-auto h-2.5 w-2.5" />
          )}
        </div>
      </div>
    </motion.div>
  )
}

/* ------------------------------------------------------------------ *
 * Memory
 * ------------------------------------------------------------------ */

export function MemoryNode({ data, selected }: NodeProps<RGNode>) {
  const meta = MEMORY_META[data.memoryKind ?? 'decision'] ?? MEMORY_META.decision
  const Icon = meta.icon
  const a = ACCENTS[data.accent]

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.94, y: 6 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={spring}
      className={cx(
        'relative rounded-md border bg-[#121114]/94 px-2 py-1.5 transition-all duration-200',
        selected ? 'border-violet/50' : 'border-line hover:border-violet/30',
        data.highlighted && 'border-amber/50 shadow-[0_0_24px_-8px_rgba(251,191,36,0.4)]',
        data.dimmed && 'opacity-[0.18]',
      )}
    >
      <Handle type="target" position={Position.Left} id="in" className="!-left-[4px]" />
      <Handle type="source" position={Position.Right} id="out" className="!-right-[4px]" />
      <div className="flex items-center gap-1">
        <Icon className={cx('h-2.5 w-2.5', a.text)} strokeWidth={2} />
        <span className={cx('font-mono text-[7px] uppercase tracking-[0.13em]', a.text)}>
          {meta.label}
        </span>
        <span className="ml-auto font-mono text-[7px] text-zinc-600">{data.meta}</span>
      </div>
      <p className="mt-0.5 line-clamp-1 text-[9px] font-medium leading-3 text-zinc-300">
        {data.title}
      </p>
    </motion.div>
  )
}

/* ------------------------------------------------------------------ *
 * Topic + cluster chrome
 * ------------------------------------------------------------------ */

export function TopicNode({ data }: NodeProps<RGNode>) {
  const a = ACCENTS[data.accent]
  return (
    <div className="group flex h-7 w-full select-none items-center gap-1.5 rounded-md border border-white/[0.06] bg-[#0D0D10]/85 px-2 backdrop-blur-sm transition-colors hover:border-white/15 hover:bg-[#151519]">
      <Handle type="target" position={Position.Bottom} id="topic-in" className="!bottom-[-4px] !left-1/2" />
      <span className={cx('h-1.5 w-1.5 rounded-full', a.dot)} />
      <span className="truncate text-[10px] font-medium tracking-[-0.005em] text-zinc-300">
        {data.title}
      </span>
      <span className="ml-auto flex items-center gap-1 font-mono text-[7.5px] text-zinc-600">
        <span className="text-zinc-500">{data.count ?? 0}</span>
        <span className="hidden uppercase tracking-wider group-hover:inline">focus</span>
      </span>
    </div>
  )
}

export function ClusterNode({ data }: NodeProps<RGNode>) {
  const a = ACCENTS[data.accent]
  return (
    <div
      className="h-full w-full rounded-xl border border-dashed border-white/[0.055]"
      style={{
        background: `radial-gradient(110% 90% at 0% 0%, ${a.hex}0A, transparent 55%)`,
      }}
    >
      <div className="pointer-events-none absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-white/[0.06] to-transparent" />
      <span
        className="absolute right-2.5 top-2.5 select-none font-mono text-[7px] uppercase tracking-[0.14em] text-white/15"
        style={{ color: `${a.hex}66` }}
      >
        auto-organized
      </span>
    </div>
  )
}
