import { useEffect, useState, type Dispatch } from 'react'
import {
  AlertTriangle,
  Check,
  Crosshair,
  Info,
  Pause,
  Play,
  RotateCcw,
  Send,
  ShieldCheck,
  UserMinus,
  X,
  XCircle,
} from 'lucide-react'
import type {
  Agent,
  AgentEffect,
  AgentStatus,
  RGNode,
  WorkspaceState,
} from '../types'
import type { WorkspaceAction } from '../state/reducer'
import {
  ACCENTS,
  AGENT_ICONS,
  Button,
  KIND_META,
  ModalShell,
  ScoreMeter,
  SectionLabel,
  StatusPill,
  cx,
} from './ui/primitives'

const AGENT_TONE: Record<AgentStatus, string> = {
  idle: 'text-zinc-500',
  thinking: 'text-amber',
  running: 'text-blue',
  waiting: 'text-amber',
  paused: 'text-zinc-400',
  done: 'text-emerald',
  rejected: 'text-rose',
  retired: 'text-zinc-600',
}

const RISK_TONE = {
  low: 'border-emerald/25 bg-emerald/[0.06] text-emerald',
  medium: 'border-amber/25 bg-amber/[0.06] text-amber',
  high: 'border-rose/25 bg-rose/[0.06] text-rose',
} as const

function effectLabel(effect: AgentEffect): string {
  switch (effect.type) {
    case 'fix-env':
      return `Patch environment step ${effect.envIndex + 1} on ${effect.experimentId}`
    case 'run-experiment':
      return `Create a scoped run · ${effect.scope}`
    case 'accept-suggestion':
      return `Accept suggested link ${effect.suggestionId}`
    case 'save-checkpoint':
      return 'Write a local checkpoint'
    default:
      return 'No workspace mutation'
  }
}

type Props = {
  state: WorkspaceState
  dispatch: Dispatch<WorkspaceAction>
  resetState?: WorkspaceState
  resetCopy?: { title: string; detail: string }
}

export default function WorkspaceDialogs({ state, dispatch, resetState, resetCopy }: Props) {
  return (
    <>
      <InspectDialog state={state} dispatch={dispatch} />
      <RedirectDialog state={state} dispatch={dispatch} />
      <OverrideDialog state={state} dispatch={dispatch} />
      <ResetDialog
        state={state}
        dispatch={dispatch}
        resetState={resetState}
        resetCopy={resetCopy}
      />
    </>
  )
}

/* ------------------------------------------------------------------ *
 * Inspect agent
 * ------------------------------------------------------------------ */

function InspectDialog({ state, dispatch }: Props) {
  const agent = state.agents.find((a) => a.id === state.inspectingAgentId)
  const close = () => dispatch({ type: 'INSPECT_AGENT', id: null })
  const pending = agent?.pending
  const Icon = agent ? AGENT_ICONS[agent.icon] : ShieldCheck
  const a = agent ? ACCENTS[agent.accent] : ACCENTS.zinc
  const paused = agent?.status === 'paused'

  return (
    <ModalShell
      open={Boolean(agent)}
      onClose={close}
      width="max-w-xl"
      labelledBy="inspect-title"
    >
      {agent ? (
        <>
          <div className="flex items-start gap-3 border-b border-line px-4 py-3.5 pr-12">
            <span
              className={cx(
                'grid h-9 w-9 shrink-0 place-items-center rounded-lg border',
                a.border,
                a.bg,
                a.text,
              )}
            >
              <Icon className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 id="inspect-title" className="text-[14px] font-semibold text-zinc-100">
                  {agent.name}
                </h2>
                <span className={cx('font-mono text-[9px] uppercase tracking-wider', AGENT_TONE[agent.status])}>
                  {agent.status}
                </span>
                {pending ? (
                  <span className="rounded border border-amber/30 bg-amber/[0.07] px-1.5 py-[1px] font-mono text-[8px] uppercase tracking-wider text-amber">
                    action waiting
                  </span>
                ) : null}
              </div>
              <p className="font-mono text-[9px] uppercase tracking-[0.1em] text-zinc-600">
                {agent.role}
              </p>
            </div>
            <div className="ml-auto hidden shrink-0 flex-col items-end gap-1 sm:flex">
              <ScoreMeter score={agent.score} accent={agent.accent} />
              <span className="font-mono text-[8px] text-zinc-600">{agent.tasks} tasks</span>
            </div>
          </div>

          <div className="thin-scroll max-h-[58vh] space-y-3.5 overflow-y-auto px-4 py-3.5">
            <div>
              <SectionLabel>Current action</SectionLabel>
              <p className="mt-1 rounded-md border border-line bg-white/[0.02] px-2.5 py-2 text-[11px] leading-5 text-zinc-300">
                {agent.action}
              </p>
            </div>

            <div>
              <SectionLabel>Reasoning · inspectable</SectionLabel>
              <ol className="mt-1.5 space-y-1.5">
                {agent.reasoning.map((line, i) => (
                  <li key={`${line}-${i}`} className="flex gap-2 text-[10.5px] leading-4 text-zinc-400">
                    <span className="mt-[1px] grid h-4 w-4 shrink-0 place-items-center rounded bg-white/[0.05] font-mono text-[8px] text-zinc-500">
                      {i + 1}
                    </span>
                    <span>{line}</span>
                  </li>
                ))}
              </ol>
            </div>

            {agent.instructions ? (
              <div className="rounded-md border border-cyan/25 bg-cyan/[0.04] p-2.5">
                <SectionLabel className="!text-cyan/70">Redirect instruction</SectionLabel>
                <p className="mt-1 text-[10.5px] leading-4 text-cyan/90">{agent.instructions}</p>
              </div>
            ) : null}

            {pending ? (
              <div className="rounded-md border border-amber/25 bg-amber/[0.04] p-2.5">
                <div className="flex items-center gap-1.5">
                  <AlertTriangle className="h-3 w-3 text-amber" />
                  <SectionLabel className="!text-amber/80">Pending action</SectionLabel>
                  <span
                    className={cx(
                      'ml-auto rounded border px-1.5 py-[1px] font-mono text-[7.5px] uppercase tracking-wider',
                      RISK_TONE[pending.risk],
                    )}
                  >
                    {pending.risk} risk · {pending.kind}
                  </span>
                </div>
                <p className="mt-1.5 text-[11.5px] font-medium text-zinc-100">{pending.title}</p>
                <p className="mt-1 text-[10px] leading-4 text-zinc-500">{pending.detail}</p>
                <p className="mt-1.5 rounded border border-line-soft bg-black/25 px-2 py-1 font-mono text-[8.5px] text-zinc-500">
                  effect · {effectLabel(pending.effect)}
                </p>
                <p className="mt-1 font-mono text-[8px] text-zinc-600">created {pending.createdAt}</p>
              </div>
            ) : (
              <div className="flex items-start gap-2 rounded-md border border-line bg-white/[0.015] p-2.5">
                <Info className="mt-0.5 h-3 w-3 shrink-0 text-zinc-600" />
                <p className="text-[10px] leading-4 text-zinc-500">
                  No destructive action is queued. Pause, redirect or retire this specialist at any
                  time; their memories stay in the timeline.
                </p>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 border-t border-line px-4 py-3">
            {pending ? (
              <>
                <Button
                  size="xs"
                  variant="primary"
                  icon={Check}
                  onClick={() => {
                    dispatch({ type: 'AGENT_APPROVE', id: agent.id })
                    close()
                  }}
                >
                  Approve action
                </Button>
                <Button
                  size="xs"
                  variant="danger"
                  icon={XCircle}
                  onClick={() => {
                    dispatch({ type: 'AGENT_REJECT', id: agent.id })
                    close()
                  }}
                >
                  Reject
                </Button>
              </>
            ) : (
              <Button
                size="xs"
                variant="outline"
                icon={paused ? Play : Pause}
                onClick={() =>
                  dispatch({ type: paused ? 'AGENT_RESUME' : 'AGENT_PAUSE', id: agent.id })
                }
              >
                {paused ? 'Resume agent' : 'Pause agent'}
              </Button>
            )}
            <Button
              size="xs"
              variant="outline"
              icon={Send}
              onClick={() => {
                dispatch({ type: 'INSPECT_AGENT', id: null })
                dispatch({ type: 'OPEN_REDIRECT_MODAL', id: agent.id })
              }}
            >
              Redirect
            </Button>
            <Button
              size="xs"
              variant="ghost"
              icon={UserMinus}
              className="ml-auto hover:text-rose"
              onClick={() => dispatch({ type: 'RETIRE_AGENT', id: agent.id })}
            >
              Retire
            </Button>
          </div>
        </>
      ) : null}
    </ModalShell>
  )
}

/* ------------------------------------------------------------------ *
 * Redirect agent
 * ------------------------------------------------------------------ */

function RedirectDialog({ state, dispatch }: Props) {
  const agent = state.agents.find((a) => a.id === state.redirectAgentId)
  const open = state.modal === 'redirect' && Boolean(agent)
  const [text, setText] = useState('')

  useEffect(() => {
    if (open) setText(agent?.instructions ?? '')
  }, [open, agent?.id, agent?.instructions])

  const close = () => dispatch({ type: 'SET_MODAL', modal: null })
  const apply = () => {
    if (!agent || !text.trim()) return
    dispatch({ type: 'AGENT_REDIRECT', id: agent.id, text })
    close()
  }

  return (
    <ModalShell open={open} onClose={close} width="max-w-lg" labelledBy="redirect-title">
      {agent ? (
        <>
          <div className="border-b border-line px-4 py-3.5 pr-12">
            <div className="flex items-center gap-2">
              <span className="grid h-7 w-7 place-items-center rounded-md bg-cyan/10 text-cyan">
                <Send className="h-3.5 w-3.5" />
              </span>
              <div>
                <h2 id="redirect-title" className="text-[13.5px] font-semibold text-zinc-100">
                  Redirect {agent.name}
                </h2>
                <p className="font-mono text-[8.5px] uppercase tracking-[0.12em] text-zinc-600">
                  {agent.role} · next action only
                </p>
              </div>
            </div>
            <p className="mt-2 text-[10.5px] leading-4 text-zinc-500">
              The instruction is logged and applied to the agent&apos;s next step. It does not
              rewrite past memories.
            </p>
          </div>

          <div className="px-4 py-3.5">
            <SectionLabel>New instruction</SectionLabel>
            <textarea
              autoFocus
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                  e.preventDefault()
                  apply()
                }
              }}
              rows={4}
              placeholder="Stay on measured metrics; do not promote abstract claims."
              className="mt-1.5 w-full resize-none rounded-md border border-line bg-black/35 px-2.5 py-2 text-[11px] leading-5 text-zinc-200 outline-none transition-colors focus:border-cyan/50"
            />
            <div className="mt-1.5 flex flex-wrap gap-1">
              {[
                'Focus only on measured metrics',
                'Prefer the cheaper branch',
                'Stop proposing new links',
              ].map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => setText(prompt)}
                  className="rounded border border-line bg-white/[0.02] px-1.5 py-0.5 font-mono text-[8px] text-zinc-500 transition-colors hover:border-cyan/40 hover:text-cyan"
                >
                  {prompt}
                </button>
              ))}
            </div>
            <div className="mt-2 flex items-center justify-between">
              <span className="font-mono text-[8px] text-zinc-600">
                logged as human · reversible via another redirect
              </span>
              <span className="font-mono text-[8px] text-zinc-600">{text.length}/280</span>
            </div>
          </div>

          <div className="flex items-center justify-end gap-1.5 border-t border-line px-4 py-3">
            <Button size="sm" variant="ghost" onClick={close}>
              Cancel
            </Button>
            <Button
              size="sm"
              variant="primary"
              icon={Send}
              disabled={!text.trim()}
              onClick={apply}
            >
              Apply redirect
            </Button>
          </div>
        </>
      ) : null}
    </ModalShell>
  )
}

/* ------------------------------------------------------------------ *
 * Override suggestion target
 * ------------------------------------------------------------------ */

function OverrideDialog({ state, dispatch }: Props) {
  const suggestion = state.suggestions.find((s) => s.id === state.overrideSuggestionId)
  const open = state.modal === 'override' && Boolean(suggestion)
  const [target, setTarget] = useState('')

  useEffect(() => {
    if (open) setTarget(suggestion?.target ?? '')
  }, [open, suggestion?.id, suggestion?.target])

  const close = () => dispatch({ type: 'SET_MODAL', modal: null })
  const options = state.nodes
    .filter(
      (n) =>
        n.data.kind !== 'cluster' &&
        n.data.kind !== 'topic' &&
        n.id !== suggestion?.source,
    )
    .sort((a, b) => a.data.kind.localeCompare(b.data.kind))

  return (
    <ModalShell open={open} onClose={close} width="max-w-xl" labelledBy="override-title">
      {suggestion ? (
        <>
          <div className="flex items-start gap-3 border-b border-line px-4 py-3.5 pr-12">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-amber/25 bg-amber/10 text-amber">
              <Crosshair className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <h2 id="override-title" className="text-[13.5px] font-semibold text-zinc-100">
                Override link target
              </h2>
              <p className="mt-0.5 text-[10.5px] leading-4 text-zinc-500">
                Keep the agent&apos;s rationale, replace its destination. The override is recorded as
                a human decision.
              </p>
            </div>
          </div>

          <div className="px-4 py-3">
            <div className="rounded-md border border-line bg-white/[0.02] p-2.5">
              <div className="flex items-center gap-1.5">
                <span className="rounded border border-amber/20 bg-amber/[0.06] px-1 py-[1px] font-mono text-[7.5px] uppercase tracking-wider text-amber/80">
                  {suggestion.kind}
                </span>
                <span className="truncate font-mono text-[8.5px] text-zinc-500">
                  {state.nodes.find((n) => n.id === suggestion.source)?.data.title ??
                    suggestion.source}{' '}
                  →{' '}
                  {state.nodes.find((n) => n.id === suggestion.target)?.data.title ??
                    suggestion.target}
                </span>
              </div>
              <p className="mt-1.5 text-[10.5px] font-medium text-zinc-300">{suggestion.label}</p>
              <p className="mt-0.5 line-clamp-2 text-[9.5px] leading-4 text-zinc-500">
                {suggestion.rationale}
              </p>
            </div>

            <div className="mt-3">
              <SectionLabel>New target</SectionLabel>
              <div className="thin-scroll mt-1.5 max-h-[220px] overflow-y-auto rounded-md border border-line">
                {options.map((node) => (
                  <TargetRow
                    key={node.id}
                    node={node}
                    selected={target === node.id}
                    proposed={suggestion.target === node.id}
                    onSelect={() => setTarget(node.id)}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 border-t border-line px-4 py-3">
            <span className="min-w-0 flex-1 truncate font-mono text-[8px] text-zinc-600">
              target ·{' '}
              {state.nodes.find((n) => n.id === target)?.data.title ?? 'choose a node'}
            </span>
            <Button size="sm" variant="ghost" onClick={close}>
              Cancel
            </Button>
            <Button
              size="sm"
              variant="primary"
              icon={Check}
              disabled={!target}
              onClick={() => {
                dispatch({ type: 'OVERRIDE_SUGGESTION', id: suggestion.id, target })
              }}
            >
              Apply override
            </Button>
          </div>
        </>
      ) : null}
    </ModalShell>
  )
}

function TargetRow({
  node,
  selected,
  proposed,
  onSelect,
}: {
  node: RGNode
  selected: boolean
  proposed: boolean
  onSelect: () => void
}) {
  const meta = KIND_META[node.data.kind]
  const Icon = meta.icon
  const a = ACCENTS[node.data.accent]
  return (
    <button
      type="button"
      onClick={onSelect}
      className={cx(
        'flex w-full items-center gap-2 border-b border-line-soft px-2.5 py-1.5 text-left transition-colors last:border-0',
        selected ? 'bg-amber/[0.06]' : 'hover:bg-white/[0.03]',
      )}
      aria-pressed={selected}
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
        <span className="block truncate text-[10.5px] text-zinc-300">{node.data.title}</span>
        <span className="block truncate font-mono text-[8px] text-zinc-600">
          {meta.label} · {node.data.meta ?? node.data.agent ?? node.id}
        </span>
      </span>
      {proposed ? (
        <span className="shrink-0 rounded border border-line px-1 font-mono text-[7px] uppercase tracking-wider text-zinc-600">
          proposed
        </span>
      ) : null}
      <span
        className={cx(
          'grid h-4 w-4 shrink-0 place-items-center rounded-full border',
          selected ? 'border-amber bg-amber text-black' : 'border-line text-transparent',
        )}
      >
        <Check className="h-2.5 w-2.5" />
      </span>
    </button>
  )
}

/* ------------------------------------------------------------------ *
 * Reset workspace
 * ------------------------------------------------------------------ */

function ResetDialog({ state, dispatch, resetState, resetCopy }: Props) {
  const open = state.modal === 'reset'
  const close = () => dispatch({ type: 'SET_MODAL', modal: null })
  const real = Boolean(resetState)
  const added = state.nodes.filter(
    (n) => !['cluster', 'topic'].includes(n.data.kind),
  ).length

  return (
    <ModalShell open={open} onClose={close} width="max-w-md" labelledBy="reset-title">
      <div className="border-b border-line px-4 py-3.5 pr-12">
        <div className="flex items-center gap-2">
          <span className="grid h-7 w-7 place-items-center rounded-md bg-rose/10 text-rose">
            <RotateCcw className="h-3.5 w-3.5" />
          </span>
          <div>
            <h2 id="reset-title" className="text-[13.5px] font-semibold text-zinc-100">
              Reset workspace?
            </h2>
            <p className="font-mono text-[8.5px] uppercase tracking-[0.12em] text-zinc-600">
              {real ? 'neon · irreversible for this user' : 'local · irreversible for this session'}
            </p>
          </div>
        </div>
      </div>
      <div className="px-4 py-3.5">
        <p className="text-[11px] leading-5 text-zinc-400">
          {real
            ? 'This clears every node you added, all runs and branches, agent suggestions and the full memory timeline from your Neon workspace. Your account and agent team stay intact.'
            : 'This clears every node you added, all runs and branches, agent suggestions and the full memory timeline. The seed workspace returns: 4 real sources, A0 reproduced and F0 failed with its proposed fix.'}
        </p>
        <div className="mt-3 grid grid-cols-3 gap-1.5">
          {[
            [String(state.nodes.length), 'nodes'],
            [String(state.memories.length), 'memories'],
            [String(state.logs.length), 'log lines'],
          ].map(([n, label]) => (
            <div key={label} className="rounded-md border border-line bg-white/[0.02] px-2 py-1.5">
              <div className="font-mono text-[15px] text-zinc-200">{n}</div>
              <div className="font-mono text-[8px] uppercase tracking-wider text-zinc-600">
                {label}
              </div>
            </div>
          ))}
        </div>
        <p className="mt-2 font-mono text-[8.5px] text-zinc-600">
          {added} user-visible nodes currently in the graph.
        </p>
      </div>
      <div className="flex items-center justify-end gap-1.5 border-t border-line px-4 py-3">
        <Button size="sm" variant="ghost" onClick={close}>
          Cancel
        </Button>
        <Button
          size="sm"
          variant="danger"
          icon={RotateCcw}
          onClick={() =>
            dispatch({
              type: 'RESET',
              state: resetState,
              message: resetCopy,
            })
          }
        >
          Reset workspace
        </Button>
      </div>
    </ModalShell>
  )
}
