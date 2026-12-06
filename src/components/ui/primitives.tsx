import React, { useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertTriangle,
  BarChart3,
  BookOpen,
  Bug,
  CheckCircle2,
  Code2,
  Database,
  FileText,
  FlaskConical,
  Hash,
  HelpCircle,
  History,
  Info,
  Layers,
  Network,
  ShieldCheck,
  Sparkles,
  StickyNote,
  Terminal,
  X,
  XCircle,
} from 'lucide-react'
import type {
  Accent,
  AgentIcon,
  NodeKind,
  RunStatus,
  Toast,
} from '../../types'

export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ')
}

/* ------------------------------------------------------------------ *
 * Palette
 * ------------------------------------------------------------------ */

export const ACCENTS: Record<
  Accent,
  { text: string; bg: string; border: string; dot: string; soft: string; hex: string; ring: string }
> = {
  amber: {
    text: 'text-amber',
    bg: 'bg-amber/10',
    border: 'border-amber/30',
    dot: 'bg-amber',
    soft: 'bg-amber/[0.055]',
    hex: '#FBBF24',
    ring: 'ring-amber/30',
  },
  emerald: {
    text: 'text-emerald',
    bg: 'bg-emerald/10',
    border: 'border-emerald/30',
    dot: 'bg-emerald',
    soft: 'bg-emerald/[0.055]',
    hex: '#34D399',
    ring: 'ring-emerald/30',
  },
  cyan: {
    text: 'text-cyan',
    bg: 'bg-cyan/10',
    border: 'border-cyan/30',
    dot: 'bg-cyan',
    soft: 'bg-cyan/[0.055]',
    hex: '#22D3EE',
    ring: 'ring-cyan/30',
  },
  violet: {
    text: 'text-violet',
    bg: 'bg-violet/10',
    border: 'border-violet/30',
    dot: 'bg-violet',
    soft: 'bg-violet/[0.055]',
    hex: '#A78BFA',
    ring: 'ring-violet/30',
  },
  blue: {
    text: 'text-blue',
    bg: 'bg-blue/10',
    border: 'border-blue/30',
    dot: 'bg-blue',
    soft: 'bg-blue/[0.055]',
    hex: '#60A5FA',
    ring: 'ring-blue/30',
  },
  rose: {
    text: 'text-rose',
    bg: 'bg-rose/10',
    border: 'border-rose/30',
    dot: 'bg-rose',
    soft: 'bg-rose/[0.055]',
    hex: '#FB7185',
    ring: 'ring-rose/30',
  },
  zinc: {
    text: 'text-zinc-400',
    bg: 'bg-white/[0.06]',
    border: 'border-white/10',
    dot: 'bg-zinc-400',
    soft: 'bg-white/[0.025]',
    hex: '#A1A1AA',
    ring: 'ring-white/10',
  },
}

/* ------------------------------------------------------------------ *
 * Node + agent vocabulary
 * ------------------------------------------------------------------ */

export const KIND_META: Record<NodeKind, { icon: React.ElementType; label: string }> = {
  paper: { icon: FileText, label: 'Paper' },
  dataset: { icon: Database, label: 'Dataset' },
  code: { icon: Code2, label: 'Code' },
  note: { icon: StickyNote, label: 'Note' },
  question: { icon: HelpCircle, label: 'Question' },
  experiment: { icon: FlaskConical, label: 'Experiment' },
  memory: { icon: History, label: 'Memory' },
  topic: { icon: Hash, label: 'Topic' },
  cluster: { icon: Layers, label: 'Cluster' },
}

export const AGENT_ICONS: Record<AgentIcon, React.ElementType> = {
  book: BookOpen,
  network: Network,
  terminal: Terminal,
  bug: Bug,
  sparkles: Sparkles,
  chart: BarChart3,
  shield: ShieldCheck,
  flask: FlaskConical,
}

export const STATUS_META: Record<
  RunStatus,
  { label: string; accent: Accent; pulse?: boolean }
> = {
  queued: { label: 'Queued', accent: 'zinc' },
  reading: { label: 'Reading', accent: 'amber', pulse: true },
  ready: { label: 'Ready', accent: 'zinc' },
  running: { label: 'Running', accent: 'blue', pulse: true },
  success: { label: 'Success', accent: 'emerald' },
  reproduced: { label: 'Reproduced', accent: 'emerald' },
  failed: { label: 'Failed', accent: 'rose' },
  fixed: { label: 'Fix applied', accent: 'amber' },
  branch: { label: 'Branch', accent: 'cyan' },
  saved: { label: 'Saved', accent: 'zinc' },
}

export const MEMORY_META: Record<
  string,
  { label: string; accent: Accent; icon: React.ElementType }
> = {
  success: { label: 'Success', accent: 'emerald', icon: CheckCircle2 },
  failure: { label: 'Failure', accent: 'rose', icon: XCircle },
  fix: { label: 'Fix', accent: 'amber', icon: ShieldCheck },
  decision: { label: 'Decision', accent: 'cyan', icon: Info },
  checkpoint: { label: 'Checkpoint', accent: 'violet', icon: History },
}

/* ------------------------------------------------------------------ *
 * Atoms
 * ------------------------------------------------------------------ */

export function BrandMark({ size = 26, className }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M5.2 6.2 12 12l6.8-5.8M12 12v7.2"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeOpacity="0.55"
      />
      <circle cx="5.2" cy="6.2" r="2.1" fill="#FBBF24" />
      <circle cx="18.8" cy="6.2" r="2.1" fill="#FBBF24" fillOpacity="0.5" />
      <circle cx="12" cy="19.2" r="2.1" fill="#FAFAFA" fillOpacity="0.85" />
      <circle cx="12" cy="12" r="1.7" fill="#FBBF24" />
    </svg>
  )
}

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'outline' | 'ghost' | 'subtle' | 'danger'
  size?: 'xs' | 'sm' | 'md'
  icon?: React.ElementType
}

export function Button({
  variant = 'outline',
  size = 'sm',
  icon: Icon,
  className,
  children,
  ...rest
}: ButtonProps) {
  const sizes = {
    xs: 'h-7 px-2.5 text-[11px] gap-1.5 rounded-md',
    sm: 'h-8 px-3 text-xs gap-1.5 rounded-md',
    md: 'h-10 px-4 text-sm gap-2 rounded-lg',
  }
  const variants = {
    primary:
      'bg-amber text-black font-semibold hover:bg-[#ffcc4d] active:bg-[#f5b301] shadow-[0_1px_0_rgba(255,255,255,0.3)_inset]',
    outline:
      'border border-line bg-white/[0.02] text-zinc-200 hover:border-zinc-600 hover:bg-white/[0.05]',
    ghost: 'text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.05]',
    subtle: 'bg-white/[0.06] text-zinc-100 hover:bg-white/[0.1]',
    danger: 'border border-rose/30 bg-rose/[0.06] text-rose hover:bg-rose/[0.12]',
  }
  return (
    <button
      type="button"
      className={cx(
        'inline-flex select-none items-center justify-center whitespace-nowrap transition-colors duration-150 disabled:pointer-events-none disabled:opacity-40',
        sizes[size],
        variants[variant],
        className,
      )}
      {...rest}
    >
      {Icon ? <Icon className={size === 'xs' ? 'h-3 w-3' : 'h-3.5 w-3.5'} strokeWidth={1.9} /> : null}
      {children}
    </button>
  )
}

export function IconButton({
  icon: Icon,
  label,
  className,
  active,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  icon: React.ElementType
  label: string
  active?: boolean
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      className={cx(
        'grid h-7 w-7 place-items-center rounded-md transition-colors duration-150',
        active
          ? 'bg-amber/15 text-amber'
          : 'text-zinc-500 hover:bg-white/[0.06] hover:text-zinc-100',
        className,
      )}
      {...rest}
    >
      <Icon className="h-3.5 w-3.5" strokeWidth={1.8} />
    </button>
  )
}

export function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="rounded border border-line bg-white/[0.03] px-1.5 py-0.5 font-mono text-[9px] font-medium text-zinc-500">
      {children}
    </kbd>
  )
}

export function SectionLabel({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <div
      className={cx(
        'font-mono text-[9px] font-medium uppercase tracking-[0.16em] text-zinc-500',
        className,
      )}
    >
      {children}
    </div>
  )
}

export function StatusPill({
  status,
  label,
  className,
  dotOnly,
}: {
  status: RunStatus
  label?: string
  className?: string
  dotOnly?: boolean
}) {
  const meta = STATUS_META[status]
  const a = ACCENTS[meta.accent]
  if (dotOnly) {
    return (
      <span className={cx('relative flex h-2 w-2', className)}>
        {meta.pulse ? (
          <span className={cx('absolute inline-flex h-full w-full animate-ping rounded-full opacity-40', a.dot)} />
        ) : null}
        <span className={cx('relative inline-flex h-2 w-2 rounded-full', a.dot)} />
      </span>
    )
  }
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1.5 rounded-full border px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.08em]',
        a.border,
        a.bg,
        a.text,
        className,
      )}
    >
      <span className={cx('h-1.5 w-1.5 rounded-full', a.dot, meta.pulse && 'animate-pulse')} />
      {label ?? meta.label}
    </span>
  )
}

export function ScoreMeter({
  score,
  accent = 'emerald',
  compact,
}: {
  score: number
  accent?: Accent
  compact?: boolean
}) {
  const a = ACCENTS[accent]
  const filled = Math.round((score / 10) * 5)
  return (
    <div className="flex items-center gap-2" title={`Value score ${score.toFixed(1)} / 10 — heuristic`}>
      <div className="flex items-end gap-[2px]">
        {[0, 1, 2, 3, 4].map((i) => (
          <span
            key={i}
            className={cx(
              'w-[3px] rounded-sm transition-colors',
              i < filled ? a.dot : 'bg-white/10',
            )}
            style={{ height: `${5 + i * 2}px` }}
          />
        ))}
      </div>
      {!compact ? (
        <span className={cx('font-mono text-[10px] tabular-nums', a.text)}>
          {score.toFixed(1)}
        </span>
      ) : null}
    </div>
  )
}

export function MiniMeter({
  pct,
  accent = 'emerald',
  className,
}: {
  pct: number
  accent?: Accent
  className?: string
}) {
  const a = ACCENTS[accent]
  return (
    <div className={cx('h-1 w-full overflow-hidden rounded-full bg-white/[0.07]', className)}>
      <div
        className={cx('h-full rounded-full transition-[width] duration-700 ease-out', a.dot)}
        style={{ width: `${Math.max(2, Math.min(100, pct))}%` }}
      />
    </div>
  )
}

export function Divider({ className }: { className?: string }) {
  return <div className={cx('h-px w-full bg-line-soft', className)} />
}

export function Switch({
  checked,
  onChange,
  label,
}: {
  checked: boolean
  onChange: (v: boolean) => void
  label: string
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cx(
        'relative h-4 w-7 shrink-0 rounded-full border transition-colors duration-200',
        checked ? 'border-amber/40 bg-amber/80' : 'border-line bg-white/[0.06]',
      )}
    >
      <span
        className={cx(
          'absolute top-[2px] h-[10px] w-[10px] rounded-full transition-all duration-200',
          checked ? 'left-[14px] bg-black' : 'left-[2px] bg-zinc-400',
        )}
      />
    </button>
  )
}

/* ------------------------------------------------------------------ *
 * Modal + toasts
 * ------------------------------------------------------------------ */

export function ModalShell({
  open,
  onClose,
  children,
  width = 'max-w-lg',
  labelledBy,
}: {
  open: boolean
  onClose: () => void
  children: React.ReactNode
  width?: string
  labelledBy?: string
}) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          className="fixed inset-0 z-[90] flex items-center justify-center p-4 sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
        >
          <button
            type="button"
            aria-label="Close dialog"
            className="absolute inset-0 cursor-default bg-black/65 backdrop-blur-sm"
            onClick={onClose}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby={labelledBy}
            className={cx(
              'relative w-full overflow-hidden rounded-xl border border-line bg-[#101013] shadow-panel',
              width,
            )}
            initial={{ opacity: 0, y: 10, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.99 }}
            transition={{ type: 'spring', stiffness: 420, damping: 34, mass: 0.8 }}
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="absolute right-3 top-3 z-10 grid h-7 w-7 place-items-center rounded-md text-zinc-500 transition-colors hover:bg-white/5 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
            {children}
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
}

export function ToastStack({
  toasts,
  onDismiss,
}: {
  toasts: Toast[]
  onDismiss: (id: string) => void
}) {
  return (
    <div className="pointer-events-none fixed bottom-9 right-4 z-[100] flex w-[320px] flex-col gap-2">
      <AnimatePresence initial={false}>
        {toasts.map((t) => (
          <ToastCard key={t.id} toast={t} onDismiss={onDismiss} />
        ))}
      </AnimatePresence>
    </div>
  )
}

function ToastCard({ toast, onDismiss }: { toast: Toast; onDismiss: (id: string) => void }) {
  useEffect(() => {
    const timer = window.setTimeout(() => onDismiss(toast.id), 4200)
    return () => window.clearTimeout(timer)
  }, [toast.id, onDismiss])

  const tone = {
    ok: { icon: CheckCircle2, accent: 'emerald' as Accent },
    info: { icon: Info, accent: 'cyan' as Accent },
    warn: { icon: AlertTriangle, accent: 'amber' as Accent },
    error: { icon: XCircle, accent: 'rose' as Accent },
  }[toast.tone]
  const Icon = tone.icon
  const a = ACCENTS[tone.accent]

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, x: 16, scale: 0.98 }}
      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
      className="pointer-events-auto flex items-start gap-2.5 rounded-lg border border-line bg-[#131316]/95 p-3 shadow-panel backdrop-blur-md"
    >
      <span className={cx('mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md', a.bg)}>
        <Icon className={cx('h-3.5 w-3.5', a.text)} strokeWidth={2} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[12px] font-medium leading-4 text-zinc-100">{toast.title}</p>
        {toast.detail ? (
          <p className="mt-0.5 text-[11px] leading-4 text-zinc-500">{toast.detail}</p>
        ) : null}
      </div>
      <button
        type="button"
        onClick={() => onDismiss(toast.id)}
        aria-label="Dismiss notification"
        className="mt-0.5 text-zinc-600 transition-colors hover:text-zinc-300"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </motion.div>
  )
}

export function EmptyState({
  icon: Icon = Info,
  title,
  body,
  action,
}: {
  icon?: React.ElementType
  title: string
  body: string
  action?: React.ReactNode
}) {
  return (
    <div className="flex h-full min-h-[160px] flex-col items-center justify-center gap-2 px-6 py-8 text-center">
      <span className="grid h-9 w-9 place-items-center rounded-lg border border-line bg-white/[0.02]">
        <Icon className="h-4 w-4 text-zinc-500" strokeWidth={1.6} />
      </span>
      <p className="text-[13px] font-medium text-zinc-300">{title}</p>
      <p className="max-w-[320px] text-[11.5px] leading-5 text-zinc-500">{body}</p>
      {action ? <div className="mt-1">{action}</div> : null}
    </div>
  )
}
