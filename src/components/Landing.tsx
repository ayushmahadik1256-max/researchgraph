import { useEffect } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  Database,
  FlaskConical,
  GitBranch,
  Network,
  Pause,
  Play,
  Sparkles,
  Terminal,
} from 'lucide-react'
import { BrandMark, Kbd, MiniMeter, cx } from './ui/primitives'

const EASE = [0.16, 1, 0.3, 1] as const

export default function Landing({
  onLaunch,
  onDemo,
  user,
  busy,
  error,
}: {
  onLaunch: () => void
  onDemo: () => void
  user?: string | null
  busy?: boolean
  error?: string | null
}) {
  const reduce = useReducedMotion()

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      const typing =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'BUTTON' ||
          target.isContentEditable)
      if (e.key === 'Enter' && !typing && !busy) {
        e.preventDefault()
        onLaunch()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onLaunch, busy])

  return (
    <motion.div
      className="relative flex min-h-screen w-full flex-col overflow-hidden bg-canvas"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, y: -14, scale: 0.996, transition: { duration: 0.35, ease: 'easeIn' } }}
      transition={{ duration: 0.5 }}
    >
      <BackdropGraph />

      <header className="relative z-20 flex h-16 shrink-0 items-center justify-between px-5 sm:px-8 lg:px-10">
        <div className="flex items-center gap-2.5">
          <BrandMark size={24} className="text-zinc-500" />
          <span className="text-[13px] font-semibold tracking-[-0.01em] text-zinc-100">
            ResearchGraph
          </span>
          <span className="ml-2 hidden rounded border border-line px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.12em] text-zinc-500 sm:inline">
            Problem 03
          </span>
        </div>
        <div className="flex items-center gap-4">
          <span className="hidden font-mono text-[9px] uppercase tracking-[0.16em] text-zinc-600 md:block">
            NavUtkarsh × Leo · Hackathon 2026
          </span>
          <button
            type="button"
            onClick={onLaunch}
            className="group inline-flex items-center gap-1.5 text-[11px] text-zinc-500 transition-colors hover:text-zinc-200"
          >
            Skip intro
            <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
          </button>
        </div>
      </header>

      <main className="relative z-10 mx-auto grid w-full max-w-[1440px] flex-1 grid-cols-1 items-center gap-10 px-5 pb-10 pt-4 sm:px-8 lg:grid-cols-[1.06fr_0.94fr] lg:gap-14 lg:px-10 lg:pt-0 xl:gap-20">
        <div className="max-w-[680px]">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15, duration: 0.5, ease: EASE }}
            className="mb-6 inline-flex items-center gap-2 rounded-full border border-line bg-white/[0.02] py-1 pl-2 pr-3"
          >
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber opacity-60" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-amber" />
            </span>
            <span className="font-mono text-[9px] uppercase tracking-[0.17em] text-zinc-400">
              Private · human-in-the-loop
            </span>
          </motion.div>

          <h1
            className="text-[clamp(2.55rem,6.4vw,5.4rem)] font-semibold leading-[0.94] tracking-[-0.047em]"
            aria-label="One workspace. One team of agents. Smarter research."
          >
            <KineticLine delay={0.22} reduce={!!reduce}>
              <span>One</span>
              <span>workspace.</span>
            </KineticLine>
            <KineticLine delay={0.3} reduce={!!reduce}>
              <span>One</span>
              <span>team</span>
              <span>of</span>
              <span>agents.</span>
            </KineticLine>
            <KineticLine delay={0.38} reduce={!!reduce} className="text-amber">
              <span>Smarter</span>
              <span>research.</span>
            </KineticLine>
          </h1>

          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.62, duration: 0.6, ease: EASE }}
            className="mt-6 max-w-[490px] text-pretty text-[13.5px] leading-6 text-zinc-400 sm:text-[14.5px] sm:leading-6"
          >
            Read sources, cluster ideas, run scoped reproductions and branch what-ifs — inside
            one living graph, with a team of agents you can inspect, pause and override.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.72, duration: 0.6, ease: EASE }}
            className="mt-8 flex flex-wrap items-center gap-4"
          >
            <button
              type="button"
              onClick={onLaunch}
              disabled={busy}
              className="group relative inline-flex h-12 items-center gap-3 overflow-hidden rounded-lg bg-amber px-5 text-[13px] font-semibold text-black shadow-[0_1px_0_rgba(255,255,255,0.35)_inset] transition-colors hover:bg-[#ffcc4d] active:bg-[#f5b301] disabled:pointer-events-none disabled:opacity-60"
            >
              <span className="relative z-10">
                {busy ? 'Opening workspace…' : user ? `Continue as ${user}` : 'Launch workspace'}
              </span>
              <span className="relative z-10 grid h-6 w-6 place-items-center rounded-md bg-black/10">
                <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-[1px] group-hover:-translate-y-[1px]" />
              </span>
              <span className="absolute inset-y-0 -left-24 w-24 skew-x-[-18deg] bg-white/25 blur-md transition-transform duration-700 group-hover:translate-x-[520px]" />
            </button>
            <button
              type="button"
              onClick={onDemo}
              disabled={busy}
              className="group inline-flex h-12 items-center gap-2 rounded-lg border border-line bg-white/[0.02] px-4 text-[12px] font-medium text-zinc-300 transition-colors hover:border-zinc-600 hover:bg-white/[0.05] disabled:pointer-events-none disabled:opacity-50"
            >
              <Play className="h-3.5 w-3.5 text-amber" />
              Try demo
            </button>
            <span className="inline-flex items-center gap-2 text-[11px] text-zinc-600">
              <Kbd>Enter ↵</Kbd>
              {user ? `signed in as @${user}` : 'workspace needs an account'}
            </span>
          </motion.div>

          {error ? (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-4 max-w-[520px] rounded-md border border-rose/25 bg-rose/[0.06] px-3 py-2 text-[10.5px] leading-4 text-rose"
            >
              {error}
            </motion.div>
          ) : null}

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.95, duration: 0.7 }}
            className="mt-9 grid max-w-[520px] grid-cols-3 gap-px overflow-hidden rounded-lg border border-line bg-line-soft"
          >
            {[
              ['06', 'loop steps, one graph'],
              ['05', 'node types, linked'],
              ['Neon', 'private per-user workspace'],
            ].map(([n, label]) => (
              <div key={label} className="bg-[#0C0C0F] px-3.5 py-3">
                <div className="font-mono text-[17px] tracking-[-0.02em] text-zinc-200">{n}</div>
                <div className="mt-0.5 text-[9.5px] leading-3.5 text-zinc-600">{label}</div>
              </div>
            ))}
          </motion.div>
        </div>

        <Preview reduce={!!reduce} />
      </main>

      <footer className="relative z-10 mx-auto flex w-full max-w-[1440px] shrink-0 flex-col gap-3 border-t border-line-soft px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:px-10">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          {[
            ['Literature Reader', 'book', 'reading'],
            ['Cluster Architect', 'network', 'mapping'],
            ['Repro Runner', 'terminal', 'env fixed'],
            ['Debugger', 'bug', 'watching'],
          ].map(([name, icon, state], i) => (
            <span key={name} className="flex items-center gap-1.5 font-mono text-[9px] text-zinc-600">
              <span
                className={cx(
                  'h-1 w-1 rounded-full',
                  i === 2 ? 'bg-emerald' : i === 3 ? 'bg-rose' : 'bg-amber',
                )}
              />
              <span className="text-zinc-500">{name}</span>
              <span className="text-zinc-700">/ {state}</span>
            </span>
          ))}
        </div>
        <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-zinc-700">
          Simulated agents · illustrative metrics · no GPU
        </span>
      </footer>
    </motion.div>
  )
}

function KineticLine({
  children,
  delay,
  reduce,
  className,
}: {
  children: React.ReactNode
  delay: number
  reduce: boolean
  className?: string
}) {
  const words = Array.isArray(children) ? children : [children]
  return (
    <span className={cx('flex flex-wrap overflow-hidden pb-[0.06em]', className)}>
      {words.map((word, i) => (
        <motion.span
          key={i}
          className="mr-[0.22em] inline-block last:mr-0"
          initial={reduce ? { opacity: 0 } : { y: '112%', opacity: 0 }}
          animate={reduce ? { opacity: 1 } : { y: 0, opacity: 1 }}
          transition={{
            delay: delay + i * 0.055,
            duration: reduce ? 0.4 : 0.75,
            ease: EASE,
          }}
        >
          {word}
        </motion.span>
      ))}
    </span>
  )
}

/* ------------------------------------------------------------------ *
 * Hero product preview
 * ------------------------------------------------------------------ */

function Preview({ reduce }: { reduce: boolean }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 26, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ delay: 0.35, duration: 0.8, ease: EASE }}
      className="relative mx-auto w-full max-w-[600px] lg:mx-0"
      aria-hidden="true"
    >
      <div className="relative aspect-[1.06/1] w-full sm:aspect-[1.15/1] lg:aspect-[0.99/1]">
        {/* glow */}
        <div
          className="absolute -inset-10 opacity-70"
          style={{
            background:
              'radial-gradient(55% 55% at 62% 42%, rgba(251,191,36,0.09), transparent 70%)',
          }}
        />

        <motion.div
          animate={reduce ? undefined : { y: [0, -6, 0] }}
          transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute inset-x-0 top-0 overflow-hidden rounded-xl border border-line bg-[#0C0C0F]/95 shadow-[0_40px_100px_-40px_rgba(0,0,0,0.9)]"
        >
          {/* window chrome */}
          <div className="flex h-9 items-center gap-3 border-b border-line-soft px-3">
            <div className="flex gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-zinc-700" />
              <span className="h-1.5 w-1.5 rounded-full bg-zinc-700" />
              <span className="h-1.5 w-1.5 rounded-full bg-zinc-700" />
            </div>
            <div className="flex min-w-0 items-center gap-1.5 font-mono text-[9px] text-zinc-600">
              <BrandMark size={12} />
              <span className="truncate">researchgraph</span>
              <span className="text-zinc-700">/</span>
              <span className="truncate text-zinc-500">lora-rank-8</span>
            </div>
            <span className="ml-auto flex items-center gap-1 rounded border border-emerald/20 bg-emerald/[0.06] px-1.5 py-0.5 font-mono text-[8px] uppercase tracking-wider text-emerald">
              <span className="h-1 w-1 rounded-full bg-emerald" />
              live
            </span>
          </div>

          {/* graph surface */}
          <div className="relative h-[300px] overflow-hidden bg-grid-sm sm:h-[330px]">
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-[#0C0C0F]" />

            <svg
              className="absolute inset-0 h-full w-full"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
            >
              <path d="M25 27 L25 62" stroke="#3f3f46" strokeWidth="0.35" />
              <path d="M45 27 L70 24" stroke="#3f3f46" strokeWidth="0.35" />
              <path d="M45 27 L70 58" stroke="#FBBF24" strokeOpacity="0.65" strokeWidth="0.4" strokeDasharray="1.2 1.2">
                <animate attributeName="stroke-dashoffset" from="0" to="-4.8" dur="1.2s" repeatCount="indefinite" />
              </path>
              <path d="M25 62 L70 58" stroke="#3f3f46" strokeWidth="0.3" strokeDasharray="0.6 1.4" />
            </svg>

            <MiniCard
              className="left-[4%] top-[9%] w-[43%]"
              icon={BookOpen}
              kind="paper · arXiv"
              title="Attention Is All You Need"
              meta="Vaswani et al. · 2017"
              accent="amber"
            />
            <MiniCard
              className="left-[4%] top-[47%] w-[43%]"
              icon={Database}
              kind="dataset"
              title="WikiText-103"
              meta="103M tokens · cached"
              accent="cyan"
            />
            <MiniCard
              className="right-[4%] top-[7%] w-[44%]"
              icon={FlaskConical}
              kind="experiment · sim"
              title="E01 · LoRA r=8"
              meta="success · 42m 10s"
              accent="blue"
              status
              bars
            />
            <MiniCard
              className="right-[4%] top-[46%] w-[44%]"
              icon={Network}
              kind="agent proposal"
              title="Question → answer"
              meta="accept · edit · override"
              accent="emerald"
            />
          </div>

          {/* agent strip */}
          <div className="relative border-t border-line-soft bg-[#0A0A0D] p-2.5">
            <div className="mb-2 flex items-center justify-between px-0.5">
              <span className="font-mono text-[8px] uppercase tracking-[0.16em] text-zinc-600">
                Agent team · 3 active
              </span>
              <span className="font-mono text-[8px] text-zinc-700">value 8.9</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <AgentPeek name="Literature Reader" action="Extracting 11 claims" accent="amber" active />
              <AgentPeek name="Env & Repro Runner" action="Awaiting approval" accent="blue" />
            </div>
          </div>
        </motion.div>

        {/* floating approval card */}
        <motion.div
          animate={reduce ? undefined : { y: [0, 7, 0] }}
          transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
          className="absolute -right-3 bottom-[13%] w-[228px] rounded-lg border border-line bg-[#141417]/95 p-3 shadow-panel backdrop-blur sm:-right-5"
        >
          <div className="flex items-center gap-2">
            <span className="grid h-6 w-6 place-items-center rounded-md bg-amber/10 text-amber">
              <Terminal className="h-3 w-3" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-[10.5px] font-medium text-zinc-200">Pin tokenizers 0.19.1</p>
              <p className="font-mono text-[8px] uppercase tracking-wider text-amber/80">
                human approval
              </p>
            </div>
          </div>
          <p className="mt-2 line-clamp-2 text-[9.5px] leading-4 text-zinc-500">
            Dependency conflict found before training. Apply the pinned wheel?
          </p>
          <div className="mt-2.5 grid grid-cols-2 gap-1.5">
            <span className="grid h-6 place-items-center rounded border border-line bg-white/[0.03] text-[9px] text-zinc-400">
              Reject
            </span>
            <span className="grid h-6 place-items-center rounded bg-amber text-[9px] font-semibold text-black">
              Approve
            </span>
          </div>
        </motion.div>

        <motion.div
          animate={reduce ? undefined : { y: [0, -5, 0] }}
          transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut', delay: 0.4 }}
          className="absolute -left-3 top-[16%] flex items-center gap-2 rounded-lg border border-line bg-[#131316]/95 px-2.5 py-2 shadow-panel backdrop-blur sm:-left-5"
        >
          <span className="grid h-5 w-5 place-items-center rounded bg-emerald/10 text-emerald">
            <CheckCircle2 className="h-3 w-3" />
          </span>
          <div>
            <p className="font-mono text-[8px] uppercase tracking-wider text-zinc-500">reproduced</p>
            <p className="text-[10px] text-zinc-300">A0 · val loss 2.87</p>
          </div>
        </motion.div>

        <motion.div
          animate={reduce ? undefined : { y: [0, 6, 0] }}
          transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut', delay: 0.8 }}
          className="absolute right-4 top-[2%] flex items-center gap-1.5 rounded-full border border-line bg-[#111114]/95 px-2 py-1 font-mono text-[8px] uppercase tracking-wider text-zinc-500 shadow-panel"
        >
          <GitBranch className="h-2.5 w-2.5 text-cyan" />
          what-if branch ready
        </motion.div>
      </div>

      <div className="mt-3 flex items-center justify-between font-mono text-[8.5px] uppercase tracking-[0.14em] text-zinc-700">
        <span className="flex items-center gap-1.5">
          <Pause className="h-2.5 w-2.5" />
          pause any agent
        </span>
        <span className="flex items-center gap-1.5">
          <Sparkles className="h-2.5 w-2.5" />
          deterministic simulation
        </span>
      </div>
    </motion.div>
  )
}

function MiniCard({
  className,
  icon: Icon,
  kind,
  title,
  meta,
  accent,
  status,
  bars,
}: {
  className?: string
  icon: React.ElementType
  kind: string
  title: string
  meta: string
  accent: 'amber' | 'cyan' | 'blue' | 'emerald'
  status?: boolean
  bars?: boolean
}) {
  const tone = {
    amber: 'text-amber bg-amber/10 border-amber/20',
    cyan: 'text-cyan bg-cyan/10 border-cyan/20',
    blue: 'text-blue bg-blue/10 border-blue/20',
    emerald: 'text-emerald bg-emerald/10 border-emerald/20',
  }[accent]
  return (
    <div className="absolute rounded-md border border-line bg-[#141417]/95 p-2 shadow-[0_8px_20px_-12px_rgba(0,0,0,0.8)]">
      <div className="flex items-center gap-1.5">
        <span className={cx('grid h-4 w-4 place-items-center rounded border', tone)}>
          <Icon className="h-2.5 w-2.5" strokeWidth={2} />
        </span>
        <span className="truncate font-mono text-[7px] uppercase tracking-[0.12em] text-zinc-600">
          {kind}
        </span>
        {status ? <span className="ml-auto h-1 w-1 rounded-full bg-emerald" /> : null}
      </div>
      <p className="mt-1.5 line-clamp-2 text-[9.5px] font-medium leading-[1.25] text-zinc-200">
        {title}
      </p>
      <p className="mt-1 font-mono text-[7.5px] text-zinc-600">{meta}</p>
      {bars ? (
        <div className="mt-1.5 space-y-1">
          <div className="h-[2px] w-full overflow-hidden rounded-full bg-white/10">
            <div className="h-full w-[66%] rounded-full bg-emerald" />
          </div>
          <div className="h-[2px] w-[80%] overflow-hidden rounded-full bg-white/10">
            <div className="h-full w-[49%] rounded-full bg-blue" />
          </div>
        </div>
      ) : null}
    </div>
  )
}

function AgentPeek({
  name,
  action,
  accent,
  active,
}: {
  name: string
  action: string
  accent: 'amber' | 'blue'
  active?: boolean
}) {
  const tone = accent === 'amber' ? 'text-amber bg-amber/10' : 'text-blue bg-blue/10'
  return (
    <div className="flex items-center gap-2 rounded-md border border-line-soft bg-white/[0.02] px-2 py-1.5">
      <span className={cx('relative grid h-5 w-5 place-items-center rounded', tone)}>
        {active ? (
          <span className="absolute inset-0 animate-ping rounded bg-current opacity-10" />
        ) : null}
        <span className="h-1.5 w-1.5 rounded-full bg-current" />
      </span>
      <div className="min-w-0">
        <p className="truncate text-[9px] font-medium text-zinc-300">{name}</p>
        <p className="truncate font-mono text-[7.5px] text-zinc-600">{action}</p>
      </div>
    </div>
  )
}

function BackdropGraph() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <div
        className="absolute inset-0 opacity-[0.55]"
        style={{
          background:
            'radial-gradient(70% 60% at 78% 38%, rgba(251,191,36,0.055), transparent 62%), radial-gradient(50% 50% at 4% 70%, rgba(34,211,238,0.035), transparent 70%)',
        }}
      />
      <div className="absolute inset-0 bg-grid opacity-[0.5] mask-fade-b" />
      <svg
        className="absolute -right-24 top-1/2 h-[820px] w-[820px] -translate-y-1/2 opacity-[0.16]"
        viewBox="0 0 400 400"
        fill="none"
      >
        <g stroke="#FAFAFA" strokeWidth="0.6">
          <path d="M80 90 L200 60 L310 140 L260 260 L130 300 L60 200 Z" />
          <path d="M200 60 L260 260M80 90 L260 260M130 300 L310 140M60 200 L200 60M130 300 L200 60" />
          <path d="M200 200 L310 140M200 200 L130 300M200 200 L80 90M200 200 L260 260" strokeOpacity="0.5" />
        </g>
        {[80, 200, 310, 260, 130, 60, 200].map((x, i) => (
          <circle
            key={i}
            cx={x}
            cy={[90, 60, 140, 260, 300, 200, 200][i]}
            r={i % 3 === 0 ? 4 : 2.5}
            fill={i % 4 === 0 ? '#FBBF24' : '#FAFAFA'}
            opacity={i % 4 === 0 ? 0.7 : 0.35}
          />
        ))}
        <circle cx="200" cy="200" r="76" stroke="#FBBF24" strokeWidth="0.4" strokeDasharray="2 6" strokeOpacity="0.5" />
      </svg>
      <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-canvas to-transparent" />
    </div>
  )
}
