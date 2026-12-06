import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { PanelRight, Sparkles } from 'lucide-react'
import { createInitialState } from '../data/seed'
import { createRealState } from '../data/real'
import { friendlyApiError, saveWorkspace } from '../lib/api'
import { playJourney } from '../lib/journey'
import { snapshotJson, toSnapshot } from '../lib/persist'
import { reducer } from '../state/reducer'
import type { SessionUser } from '../lib/api'
import type { WorkspaceState } from '../types'
import AddSourceDialog from './AddSourceDialog'
import AgentPanel from './AgentPanel'
import BottomDrawer from './BottomDrawer'
import ExportDialog from './ExportDialog'
import GraphCanvas from './canvas/GraphCanvas'
import ListView from './ListView'
import StatusBar from './StatusBar'
import TopBar, { type SyncStatus } from './TopBar'
import WorkspaceDialogs from './WorkspaceDialogs'
import { ToastStack } from './ui/primitives'

type Props = {
  onExit: () => void
  mode?: 'demo' | 'real'
  user?: SessionUser | null
  initialState?: WorkspaceState
  onSignOut?: () => void
}

export default function Workspace({
  onExit,
  mode = 'demo',
  user,
  initialState,
  onSignOut,
}: Props) {
  const isReal = mode === 'real'
  const [state, dispatch] = useReducer(
    reducer,
    initialState,
    (seed: WorkspaceState | undefined) => seed ?? createInitialState(),
  )
  const stateRef = useRef(state)
  stateRef.current = state

  const journeyToken = useRef(0)
  const focusNonce = useRef(0)
  const autoTimers = useRef(new Map<string, number>())
  const [focusReq, setFocusReq] = useState<{ id: string; nonce: number } | null>(null)
  const [addSourceOpen, setAddSourceOpen] = useState(false)

  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle')
  const lastSynced = useRef<string | null>(null)
  const saving = useRef(false)
  const syncErrorShown = useRef(false)

  const resetState = useMemo(
    () => (isReal && user ? createRealState(user.username) : undefined),
    [isReal, user],
  )

  const dismissToast = useCallback(
    (id: string) => dispatch({ type: 'DISMISS_TOAST', id }),
    [],
  )

  /* -------------------------------------------------------------- *
   * Neon persistence
   * -------------------------------------------------------------- */
  const saveNow = useCallback(async () => {
    if (!isReal) {
      dispatch({ type: 'MARK_SAVED' })
      return
    }
    if (saving.current) return

    const snapshot = toSnapshot(stateRef.current)
    const json = JSON.stringify(snapshot)
    if (json === lastSynced.current) {
      dispatch({ type: 'MARK_SAVED' })
      setSyncStatus('saved')
      return
    }

    saving.current = true
    setSyncStatus('saving')
    try {
      await saveWorkspace(snapshot)
      lastSynced.current = json
      syncErrorShown.current = false
      setSyncStatus('saved')
      dispatch({ type: 'MARK_SAVED' })
    } catch (error) {
      setSyncStatus('error')
      if (!syncErrorShown.current) {
        syncErrorShown.current = true
        dispatch({
          type: 'TOAST',
          toast: {
            tone: 'error',
            title: 'Changes not synced',
            detail: friendlyApiError(error),
          },
        })
      }
    } finally {
      saving.current = false
    }
  }, [isReal])

  useEffect(() => {
    if (!isReal) return
    if (lastSynced.current === null) {
      lastSynced.current = snapshotJson(stateRef.current)
    }
  }, [isReal])

  useEffect(() => {
    if (!isReal || lastSynced.current === null) return
    const json = snapshotJson(state)
    if (json === lastSynced.current) return

    setSyncStatus((current) => (current === 'saving' ? current : 'pending'))
    const timer = window.setTimeout(() => {
      void saveNow()
    }, 850)
    return () => window.clearTimeout(timer)
  }, [state, isReal, saveNow])

  /* -------------------------------------------------------------- *
   * Focus + navigation
   * -------------------------------------------------------------- */
  const focusNode = useCallback((id: string) => {
    focusNonce.current += 1
    dispatch({ type: 'SELECT_NODE', id })
    dispatch({ type: 'HIGHLIGHT', id })
    dispatch({ type: 'SET_VIEW', view: 'graph' })
    setFocusReq({ id, nonce: focusNonce.current })
  }, [])

  const openNode = useCallback(
    (id: string) => {
      const node = stateRef.current.nodes.find((n) => n.id === id)
      focusNode(id)
      if (node?.data.kind === 'experiment') {
        dispatch({ type: 'OPEN_EXPERIMENT', id })
      }
    },
    [focusNode],
  )

  /* -------------------------------------------------------------- *
   * Demo journey orchestration
   * -------------------------------------------------------------- */
  const startJourney = useCallback(() => {
    if (isReal) return
    const current = stateRef.current
    if (current.journey.status === 'running') return
    const token = ++journeyToken.current
    const needsReset = current.journey.status !== 'idle'

    const begin = () => {
      if (journeyToken.current !== token) return
      dispatch({ type: 'JOURNEY_START' })
      void playJourney({
        dispatch,
        getState: () => stateRef.current,
        isAlive: () => journeyToken.current === token,
      }).catch((error: unknown) => {
        if (journeyToken.current !== token) return
        dispatch({
          type: 'TOAST',
          toast: {
            tone: 'error',
            title: 'Journey interrupted',
            detail: error instanceof Error ? error.message : 'The script could not finish.',
          },
        })
      })
    }

    if (needsReset) {
      dispatch({ type: 'RESET' })
      // Let the reset render before the script reads its first snapshot.
      window.setTimeout(begin, 90)
    } else {
      begin()
    }
  }, [isReal])

  const stopJourney = useCallback(() => {
    journeyToken.current += 1
    if (stateRef.current.journey.status === 'running') {
      dispatch({
        type: 'JOURNEY_STOP',
        reason: `Stopped by researcher at step ${Math.max(1, stateRef.current.journey.step)}/6. The graph keeps everything completed so far.`,
      })
    }
  }, [])

  /* -------------------------------------------------------------- *
   * Auto-complete simulated runs (exactly one timer per node)
   * -------------------------------------------------------------- */
  useEffect(() => {
    const timers = autoTimers.current
    return () => {
      timers.forEach((timer) => window.clearTimeout(timer))
      timers.clear()
    }
  }, [])

  useEffect(() => {
    for (const node of state.nodes) {
      if (
        node.data.autoRun &&
        node.data.status === 'running' &&
        !autoTimers.current.has(node.id)
      ) {
        const delay = 2300 + (state.revision % 5) * 90
        const timer = window.setTimeout(() => {
          autoTimers.current.delete(node.id)
          dispatch({ type: 'COMPLETE_RUN', id: node.id })
        }, delay)
        autoTimers.current.set(node.id, timer)
      }
    }
  }, [state.nodes, state.revision])

  /* -------------------------------------------------------------- *
   * Keyboard shortcuts
   * -------------------------------------------------------------- */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      const typing =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault()
        void saveNow()
        return
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'e') {
        e.preventDefault()
        dispatch({ type: 'SET_MODAL', modal: 'export' })
        return
      }
      if (typing || e.metaKey || e.ctrlKey || e.altKey) return
      if (e.key === 'g') dispatch({ type: 'SET_VIEW', view: 'graph' })
      if (e.key === 'f') dispatch({ type: 'SET_VIEW', view: 'focus' })
      if (e.key === 'l') dispatch({ type: 'SET_VIEW', view: 'list' })
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [saveNow])

  /* -------------------------------------------------------------- *
   * Exit cancels any in-flight journey script
   * -------------------------------------------------------------- */
  const handleExit = useCallback(() => {
    journeyToken.current += 1
    if (isReal) void saveNow()
    onExit()
  }, [onExit, isReal, saveNow])

  const handleSignOut = useCallback(async () => {
    if (!onSignOut) return
    if (isReal) await saveNow()
    onSignOut()
  }, [isReal, onSignOut, saveNow])

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.35 }}
      className="flex h-screen w-screen flex-col overflow-hidden bg-canvas text-zinc-100"
    >
      <TopBar
        state={state}
        dispatch={dispatch}
        onStartJourney={startJourney}
        onFocusNode={focusNode}
        onExit={handleExit}
        mode={mode}
        user={user}
        syncStatus={syncStatus}
        onAddSource={isReal ? () => setAddSourceOpen(true) : undefined}
        onSaveNow={() => void saveNow()}
        onSignOut={onSignOut ? handleSignOut : undefined}
      />

      <div className="flex min-h-0 flex-1">
        <div className="relative flex min-w-0 flex-1 flex-col">
          <div className="relative min-h-0 flex-1">
            {state.view === 'list' ? (
              <ListView state={state} dispatch={dispatch} onOpenNode={openNode} />
            ) : (
              <GraphCanvas
                state={state}
                dispatch={dispatch}
                focusReq={focusReq}
                onStartJourney={startJourney}
                onStopJourney={stopJourney}
                mode={mode}
                onAddSource={isReal ? () => setAddSourceOpen(true) : undefined}
              />
            )}

            {!state.sidebarOpen ? (
              <button
                type="button"
                onClick={() => dispatch({ type: 'SET_SIDEBAR', open: true })}
                className="absolute right-3 top-3 z-20 inline-flex items-center gap-1.5 rounded-md border border-line bg-[#0E0E11]/92 px-2 py-1.5 font-mono text-[8.5px] uppercase tracking-[0.12em] text-zinc-500 shadow-panel backdrop-blur transition-colors hover:text-zinc-200"
              >
                <PanelRight className="h-3 w-3" />
                agents
                {state.agents.some((a) => a.pending) ? (
                  <span className="h-1 w-1 animate-pulse rounded-full bg-amber" />
                ) : null}
              </button>
            ) : null}

            {/* first-run hint — quiet, dismisses itself with the first journey */}
            <AnimatePresence>
              {!isReal &&
              state.journey.status === 'idle' &&
              state.memories.length <= 2 &&
              !state.drawer.open ? (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 6 }}
                  transition={{ delay: 0.6, duration: 0.4 }}
                  className="pointer-events-none absolute bottom-3 left-1/2 z-20 -translate-x-1/2"
                >
                  <button
                    type="button"
                    onClick={startJourney}
                    className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-amber/25 bg-[#121110]/95 px-3 py-1.5 text-[10.5px] text-zinc-300 shadow-panel backdrop-blur transition-colors hover:border-amber/50"
                  >
                    <Sparkles className="h-3 w-3 text-amber" />
                    <span className="whitespace-nowrap">
                      Start the 6-step loop
                      <span className="ml-1 font-mono text-[8.5px] text-zinc-600">
                        paper → question → run → branch → save
                      </span>
                    </span>
                  </button>
                </motion.div>
              ) : null}
            </AnimatePresence>
          </div>

          <AnimatePresence initial={false}>
            {state.drawer.open ? <BottomDrawer key="drawer" state={state} dispatch={dispatch} /> : null}
          </AnimatePresence>

          <StatusBar state={state} dispatch={dispatch} mode={mode} user={user} />
        </div>

        {state.sidebarOpen ? <AgentPanel state={state} dispatch={dispatch} /> : null}
      </div>

      <ExportDialog state={state} dispatch={dispatch} />
      <WorkspaceDialogs
        state={state}
        dispatch={dispatch}
        resetState={resetState}
        resetCopy={
          isReal
            ? {
                title: 'Workspace reset',
                detail:
                  'Your Neon workspace is empty. Agents are ready for a new source; the account stays intact.',
              }
            : undefined
        }
      />
      {isReal ? (
        <AddSourceDialog
          open={addSourceOpen}
          onClose={() => setAddSourceOpen(false)}
          state={state}
          dispatch={dispatch}
        />
      ) : null}
      <ToastStack toasts={state.toasts} onDismiss={dismissToast} />
    </motion.div>
  )
}
