import { useState, type Dispatch } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Check,
  Eye,
  Pause,
  Play,
  Plus,
  Send,
  ShieldCheck,
  Sparkles,
  UserMinus,
  Users,
  X,
  Zap,
} from 'lucide-react'
import type { Agent, AgentStatus, SpawnSpec, WorkspaceState } from '../types'
import type { WorkspaceAction } from '../state/reducer'
import {
  ACCENTS,
  AGENT_ICONS,
  Button,
  IconButton,
  ScoreMeter,
  Switch,
  cx,
} from './ui/primitives'

const AGENT_STATUS: Record<
  AgentStatus,
  { label: string; dot: string; text: string; pulse?: boolean }
> = {
  idle: { label: 'Idle', dot: 'bg-zinc-500', text: 'text-zinc-500' },
  thinking: { label: 'Thinking', dot: 'bg-amber', text: 'text-amber', pulse: true },
  running: { label: 'Running', dot: 'bg-blue', text: 'text-blue', pulse: true },
  waiting: { label: 'Needs you', dot: 'bg-amber', text: 'text-amber', pulse: true },
  paused: { label: 'Paused', dot: 'bg-zinc-400', text: 'text-zinc-400' },
  done: { label: 'Done', dot: 'bg-emerald', text: 'text-emerald' },
  rejected: { label: 'Rejected', dot: 'bg-rose', text: 'text-rose' },
  retired: { label: 'Retired', dot: 'bg-zinc-600', text: 'text-zinc-600' },
}

const RISK: Record<'low' | 'medium' | 'high', string> = {
  low: 'border-emerald/25 bg-emerald/[0.06] text-emerald',
  medium: 'border-amber/25 bg-amber/[0.06] text-amber',
  high: 'border-rose/25 bg-rose/[0.06] text-rose',
}

const SPAWN_PRESETS: SpawnSpec[] = [
  {
    id: 'statistician',
    name: 'Statistician',
    role: 'Metric review & uncertainty',
    icon: 'chart',
    accent: 'emerald',
    score: 8.6,
    reasoning: [
      'Checks whether a delta is larger than the observed noise band.',
      'Labels every simulated metric and refuses to quote a paper number as reproduced.',
      'Suggests the smallest extra run that would settle a claim.',
    ],
  },
  {
    id: 'skeptic',
    name: 'Method Skeptic',
    role: 'Claims & confound audit',
    icon: 'shield',
    accent: 'violet',
    score: 8.8,
    reasoning: [
      'Looks for confounds before a finding is promoted to a note.',
      'Separates measured evidence from claims copied out of an abstract.',
      'Escalates only when the graph would otherwise overstate a result.',
    ],
  },
  {
    id: 'steward',
    name: 'Dataset Steward',
    role: 'Provenance & splits',
    icon: 'sparkles',
    accent: 'cyan',
    score: 8.3,
    reasoning: [
      'Pins dataset revisions, licenses and split sizes next to each run.',
      'Flags evaluation leakage between train and eval subsets.',
      'Keeps provenance links visible instead of burying them in logs.',
    ],
  },
]

type Props = {
  state: WorkspaceState
  dispatch: Dispatch<WorkspaceAction>
}

export default function AgentPanel({ state, dispatch }: Props) {
  const [spawnOpen, setSpawnOpen] = useState(false)
  const [retiredOpen, setRetiredOpen] = useState(false)
  const pending = state.agents.filter((a) => a.pending).length

  return (
    <aside className="relative flex h-full w-[306px] shrink-0 flex-col border-l border-line bg-[#0B0B0E] xl:w-[334px]">
      <div className="relative flex h-[52px] shrink-0 items-center gap-2 border-b border-line px-3">
        <span className="grid h-6 w-6 place-items-center rounded-md border border-line bg-white/[0.03]">
          <Users className="h-3.5 w-3.5 text-zinc-400" />
        </span>
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="text-[12px] font-semibold tracking-[-0.01em] text-zinc-100">
              Agent team
            </span>
            <span className="rounded bg-white/[0.06] px-1.5 py-[1px] font-mono text-[8px] text-zinc-400">
              {state.agents.length}
            </span>
          </div>
          <p className="truncate font-mono text-[8px] uppercase tracking-[0.12em] text-zinc-600">
            {pending ? `${pending} action${pending > 1 ? 's' : ''} need you` : 'controller · human-gated'}
          </p>
        </div>
        <Button
          size="xs"
          variant="outline"
          icon={Plus}
          className="ml-auto h-6 px-2"
          onClick={() => setSpawnOpen((v) => !v)}
        >
          <span className="hidden xl:inline">Spawn</span>
        </Button>

        <AnimatePresence>
          {spawnOpen ? (
            <>
              <button
                type="button"
                aria-label="Close spawn menu"
                className="fixed inset-0 z-40 cursor-default"
                onClick={() => setSpawnOpen(false)}
              />
              <motion.div
                initial={{ opacity: 0, y: -5, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -4, scale: 0.98 }}
                transition={{ duration: 0.15 }}
                className="absolute right-3 top-[48px] z-50 w-[248px] overflow-hidden rounded-lg border border-line bg-[#111114] p-1.5 shadow-panel"
              >
                <div className="px-1.5 pb-1 pt-0.5 font-mono text-[8px] uppercase tracking-[0.14em] text-zinc-600">
                  Spawn a specialist
                </div>
                {SPAWN_PRESETS.map((spec) => {
                  const exists = [...state.agents, ...state.retired].some((a) => a.id === spec.id)
                  const a = ACCENTS[spec.accent]
                  const Icon = AGENT_ICONS[spec.icon]
                  return (
                    <button
                      key={spec.id}
                      type="button"
                      disabled={exists}
                      onClick={() => {
                        dispatch({ type: 'SPAWN_AGENT', spec })
                        setSpawnOpen(false)
                      }}
                      className="flex w-full items-start gap-2 rounded-md px-1.5 py-1.5 text-left transition-colors hover:bg-white/[0.05] disabled:opacity-40"
                    >
                      <span
                        className={cx(
                          'mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded',
                          a.bg,
                          a.text,
                        )}
                      >
                        <Icon className="h-3 w-3" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-[11px] font-medium text-zinc-200">
                          {spec.name}
                        </span>
                        <span className="block truncate font-mono text-[8.5px] text-zinc-600">
                          {exists ? 'already on the team' : spec.role}
                        </span>
                      </span>
                    </button>
                  )
                })}
              </motion.div>
            </>
          ) : null}
        </AnimatePresence>
      </div>

      <div className="thin-scroll min-h-0 flex-1 overflow-y-auto px-2.5 py-2.5">
        {/* controller */}
        <div className="relative overflow-hidden rounded-lg border border-amber/20 bg-amber/[0.035] p-2.5">
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(90% 120% at 0% 0%, rgba(251,191,36,0.07), transparent 62%)',
            }}
          />
          <div className="relative flex items-center gap-2">
            <span className="grid h-7 w-7 place-items-center rounded-md border border-amber/25 bg-amber/10 text-amber">
              <ShieldCheck className="h-3.5 w-3.5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[11.5px] font-semibold text-zinc-100">Controller</p>
              <p className="font-mono text-[8px] uppercase tracking-[0.13em] text-amber/70">
                orchestration · {state.controller.spawns} spawned
              </p>
            </div>
            <span
              className={cx(
                'inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 font-mono text-[7.5px] uppercase tracking-wider',
                state.controller.autopilot
                  ? 'border-amber/30 bg-amber/10 text-amber'
                  : 'border-line bg-white/[0.03] text-zinc-500',
              )}
            >
              <span
                className={cx(
                  'h-1 w-1 rounded-full',
                  state.controller.autopilot ? 'animate-pulse bg-amber' : 'bg-zinc-500',
                )}
              />
              {state.controller.autopilot ? 'auto' : 'gated'}
            </span>
          </div>
          <p className="relative mt-1.5 text-[10.5px] leading-4 text-zinc-400">
            {state.controller.summary}
          </p>
          <div className="relative mt-2 flex items-center gap-2 border-t border-amber/10 pt-1.5">
            <span className="font-mono text-[8px] uppercase tracking-[0.12em] text-zinc-600">
              autopilot
            </span>
            <Switch
              checked={state.controller.autopilot}
              label="Toggle controller autopilot"
              onChange={(on) =>
                dispatch({
                  type: 'CONTROLLER_PATCH',
                  patch: {
                    autopilot: on,
                    summary: on
                      ? 'Autopilot on · agents propose, human gates still apply.'
                      : 'Autopilot off · every agent step waits for a human decision.',
                  },
                })
              }
            />
            <span className="ml-auto font-mono text-[8px] text-zinc-600">
              {state.agents.reduce((n, a) => n + a.tasks, 0)} tasks run
            </span>
          </div>
        </div>

        <div className="mt-2.5 space-y-2">
          {state.agents.map((agent) => (
            <AgentCard key={agent.id} agent={agent} dispatch={dispatch} />
          ))}
        </div>

        {state.retired.length ? (
          <div className="mt-2.5 rounded-lg border border-line bg-white/[0.012]">
            <button
              type="button"
              onClick={() => setRetiredOpen((v) => !v)}
              className="flex w-full items-center gap-2 px-2.5 py-2 text-left"
            >
              <UserMinus className="h-3 w-3 text-zinc-600" />
              <span className="font-mono text-[8px] uppercase tracking-[0.13em] text-zinc-500">
                Retired · {state.retired.length}
              </span>
              <span className="ml-auto font-mono text-[8px] text-zinc-600">
                {retiredOpen ? 'hide' : 'show'}
              </span>
            </button>
            {retiredOpen ? (
              <ul className="space-y-1 border-t border-line-soft px-2.5 py-2">
                {state.retired.map((a) => (
                  <li key={a.id} className="flex items-center gap-2">
                    <span className="h-1 w-1 shrink-0 rounded-full bg-zinc-600" />
                    <span className="min-w-0 flex-1 truncate text-[10px] text-zinc-500">
                      {a.name}
                    </span>
                    <span className="font-mono text-[8px] text-zinc-600">
                      {a.score.toFixed(1)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}

        <p className="mt-3 px-1 font-mono text-[8px] leading-3.5 text-zinc-700">
          Value score is a local heuristic, not a model benchmark. Every action is reversible
          until you reset.
        </p>
      </div>
    </aside>
  )
}

function AgentCard({ agent, dispatch }: { agent: Agent; dispatch: Dispatch<WorkspaceAction> }) {
  const Icon = AGENT_ICONS[agent.icon]
  const a = ACCENTS[agent.accent]
  const status = AGENT_STATUS[agent.status]
  const paused = agent.status === 'paused'
  const pending = agent.pending

  return (
    <div
      className={cx(
        'rounded-lg border bg-white/[0.018] p-2.5 transition-colors',
        pending ? 'border-amber/30' : 'border-line hover:border-zinc-700',
      )}
    >
      <div className="flex items-start gap-2">
        <span className={cx('mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-md', a.bg, a.text)}>
          <Icon className="h-3 w-3" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <span className="truncate text-[11.5px] font-medium text-zinc-100">{agent.name}</span>
            <span className="ml-auto flex shrink-0 items-center gap-1 font-mono text-[8px]">
              <span className="relative flex h-1.5 w-1.5">
                {status.pulse ? (
                  <span className={cx('absolute inline-flex h-full w-full animate-ping rounded-full opacity-50', status.dot)} />
                ) : null}
                <span className={cx('relative inline-flex h-1.5 w-1.5 rounded-full', status.dot)} />
              </span>
              <span className={status.text}>{status.label}</span>
            </span>
          </div>
          <p className="truncate font-mono text-[8px] uppercase tracking-[0.1em] text-zinc-600">
            {agent.role}
          </p>
        </div>
      </div>

      <p className="mt-1.5 line-clamp-2 text-[10px] leading-4 text-zinc-400">{agent.action}</p>
      <p className="mt-1 line-clamp-1 font-mono text-[8.5px] leading-3.5 text-zinc-600">
        {agent.reasoning[0]}
      </p>

      <div className="mt-2 flex items-center gap-2">
        <ScoreMeter score={agent.score} accent={agent.accent} />
        <span className="font-mono text-[8px] text-zinc-600">{agent.tasks} tasks</span>
        <span className="mx-0.5 h-3 w-px bg-line" />
        <div className="ml-auto flex items-center gap-0.5">
          <IconButton
            icon={paused ? Play : Pause}
            label={paused ? `Resume ${agent.name}` : `Pause ${agent.name}`}
            onClick={() =>
              dispatch({ type: paused ? 'AGENT_RESUME' : 'AGENT_PAUSE', id: agent.id })
            }
          />
          <IconButton
            icon={Send}
            label={`Redirect ${agent.name}`}
            onClick={() => dispatch({ type: 'OPEN_REDIRECT_MODAL', id: agent.id })}
          />
          <IconButton
            icon={Eye}
            label={`Inspect ${agent.name}`}
            onClick={() => dispatch({ type: 'INSPECT_AGENT', id: agent.id })}
          />
        </div>
      </div>

      {pending ? (
        <div className="mt-2.5 rounded-md border border-amber/25 bg-amber/[0.045] p-2">
          <div className="flex items-center gap-1.5">
            <Zap className="h-3 w-3 text-amber" />
            <span className="font-mono text-[7.5px] uppercase tracking-[0.13em] text-amber/80">
              approval needed
            </span>
            <span
              className={cx(
                'ml-auto rounded border px-1 py-[1px] font-mono text-[7px] uppercase tracking-wider',
                RISK[pending.risk],
              )}
            >
              {pending.risk} risk
            </span>
          </div>
          <p className="mt-1.5 text-[10.5px] font-medium leading-4 text-zinc-200">
            {pending.title}
          </p>
          <p className="mt-1 line-clamp-2 text-[9.5px] leading-4 text-zinc-500">{pending.detail}</p>
          <div className="mt-2 flex items-center gap-1">
            <Button
              size="xs"
              variant="primary"
              icon={Check}
              className="h-6 px-2 text-[10px]"
              onClick={() => dispatch({ type: 'AGENT_APPROVE', id: agent.id })}
            >
              Approve
            </Button>
            <Button
              size="xs"
              variant="outline"
              icon={Eye}
              className="h-6 px-2 text-[10px]"
              onClick={() => dispatch({ type: 'INSPECT_AGENT', id: agent.id })}
            >
              Inspect
            </Button>
            <Button
              size="xs"
              variant="ghost"
              icon={X}
              className="ml-auto h-6 px-2 text-[10px] hover:text-rose"
              onClick={() => dispatch({ type: 'AGENT_REJECT', id: agent.id })}
            >
              Reject
            </Button>
          </div>
        </div>
      ) : null}

      {agent.instructions ? (
        <p className="mt-2 truncate rounded border border-cyan/20 bg-cyan/[0.04] px-1.5 py-1 font-mono text-[8.5px] text-cyan/80">
          <Sparkles className="mr-1 inline h-2.5 w-2.5" />
          {agent.instructions}
        </p>
      ) : null}
    </div>
  )
}
