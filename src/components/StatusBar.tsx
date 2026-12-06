import type { Dispatch } from 'react'
import { CheckCircle2, CircleDot, Database, History, Terminal, WifiOff } from 'lucide-react'
import type { WorkspaceState } from '../types'
import type { WorkspaceAction } from '../state/reducer'
import { cx } from './ui/primitives'

export default function StatusBar({
  state,
  dispatch,
  mode = 'demo',
  user,
}: {
  state: WorkspaceState
  dispatch: Dispatch<WorkspaceAction>
  mode?: 'demo' | 'real'
  user?: { username: string } | null
}) {
  const visibleNodes = state.nodes.filter((n) => !n.hidden).length
  const visibleEdges = state.edges.filter((e) => !e.hidden).length
  const pending = state.agents.filter((a) => a.pending).length
  const isReal = mode === 'real'

  return (
    <footer className="flex h-[26px] shrink-0 items-center gap-3 border-t border-line bg-[#0A0A0D] px-3 font-mono text-[8.5px] text-zinc-600">
      <span className="flex items-center gap-1 text-zinc-500">
        <CircleDot className="h-2.5 w-2.5 text-amber/70" />
        workspace
      </span>
      <span className="h-3 w-px bg-line" />
      <span>{visibleNodes} nodes</span>
      <span>{visibleEdges} links</span>
      <span className="hidden sm:inline">{state.memories.length} memories</span>
      {pending ? (
        <span className="hidden items-center gap-1 text-amber/80 sm:flex">
          <span className="h-1 w-1 animate-pulse rounded-full bg-amber" />
          {pending} approval{pending > 1 ? 's' : ''}
        </span>
      ) : null}

      <span className="ml-auto flex items-center gap-2">
        <button
          type="button"
          onClick={() => dispatch({ type: 'OPEN_DRAWER', tab: 'console' })}
          className={cx(
            'inline-flex items-center gap-1 rounded px-1 py-0.5 transition-colors hover:bg-white/[0.05] hover:text-zinc-300',
            state.drawer.open && state.drawer.tab === 'console' && 'text-zinc-300',
          )}
        >
          <Terminal className="h-2.5 w-2.5" />
          console
        </button>
        <button
          type="button"
          onClick={() => dispatch({ type: 'OPEN_DRAWER', tab: 'memory' })}
          className={cx(
            'inline-flex items-center gap-1 rounded px-1 py-0.5 transition-colors hover:bg-white/[0.05] hover:text-zinc-300',
            state.drawer.open && state.drawer.tab === 'memory' && 'text-zinc-300',
          )}
        >
          <History className="h-2.5 w-2.5" />
          memory
        </button>
        <span className="h-3 w-px bg-line" />
        <span className="hidden items-center gap-1 text-zinc-600 lg:flex">
          {isReal ? (
            <>
              <Database className="h-2.5 w-2.5 text-emerald/60" />
              neon · persisted
            </>
          ) : (
            <>
              <WifiOff className="h-2.5 w-2.5" />
              offline · simulated
            </>
          )}
        </span>
        <span className="hidden h-3 w-px bg-line lg:block" />
        {isReal ? (
          <span className="flex items-center gap-1 text-zinc-500">
            <span className="h-1 w-1 rounded-full bg-emerald" />
            @{user?.username ?? 'researcher'}
          </span>
        ) : (
          <span
            className={cx(
              'flex items-center gap-1',
              state.journey.status === 'running'
                ? 'text-amber/80'
                : state.journey.status === 'done'
                  ? 'text-emerald/70'
                  : 'text-zinc-600',
            )}
          >
            {state.journey.status === 'done' ? (
              <CheckCircle2 className="h-2.5 w-2.5" />
            ) : (
              <span
                className={cx(
                  'h-1 w-1 rounded-full',
                  state.journey.status === 'running' ? 'animate-pulse bg-amber' : 'bg-zinc-600',
                )}
              />
            )}
            {state.journey.status === 'idle'
              ? 'journey idle'
              : state.journey.status === 'running'
                ? `step ${Math.min(state.journey.step, 6)}/6`
                : state.journey.status === 'done'
                  ? 'loop complete'
                  : 'stopped'}
          </span>
        )}
        <span className="hidden h-3 w-px bg-line xl:block" />
        <span className="hidden xl:inline">
          {state.savedAt ? `saved ${state.savedAt}` : isReal ? 'waiting for first save' : 'unsaved draft'}
        </span>
      </span>
    </footer>
  )
}
