import type { Connection, EdgeChange, NodeChange } from '@xyflow/react'
import type {
  Agent,
  AgentAction,
  ControllerState,
  DrawerTab,
  LogLevel,
  LogLine,
  MemoryEvent,
  ModalKind,
  RGEdge,
  RGNode,
  RGNodeData,
  RGNodePatch,
  RunStatus,
  SpawnSpec,
  Suggestion,
  Toast,
  ViewMode,
  WorkspaceState,
} from '../types'
import {
  branchMetrics,
  createInitialState,
  LAB_SLOTS,
  loraRunMetrics,
  memoryNode,
  nowTime,
} from '../data/seed'

/* ------------------------------------------------------------------ *
 * Actions
 * ------------------------------------------------------------------ */

export type WorkspaceAction =
  | { type: 'NODES_CHANGE'; changes: NodeChange<RGNode>[] }
  | { type: 'EDGES_CHANGE'; changes: EdgeChange<RGEdge>[] }
  | { type: 'CONNECT'; connection: Connection }
  | { type: 'ADD_NODES'; nodes: RGNode[]; edges?: RGEdge[]; select?: string }
  | { type: 'ADD_EDGES'; edges: RGEdge[] }
  | { type: 'PATCH_NODE'; id: string; data: RGNodePatch; status?: RunStatus }
  | { type: 'REMOVE_NODES'; ids: string[] }
  | { type: 'REMOVE_EDGE'; id: string }
  | { type: 'SELECT_NODE'; id: string | null }
  | { type: 'SELECT_EDGE'; id: string | null }
  | { type: 'SELECT_SUGGESTION'; id: string | null }
  | { type: 'SET_VIEW'; view: ViewMode }
  | { type: 'SET_SEARCH'; q: string }
  | { type: 'SET_FOCUS_TOPIC'; id: string | null }
  | { type: 'HIGHLIGHT'; id: string | null }
  | { type: 'OPEN_EXPERIMENT'; id: string }
  | { type: 'OPEN_DRAWER'; tab?: DrawerTab }
  | { type: 'CLOSE_DRAWER' }
  | { type: 'SET_TAB'; tab: DrawerTab }
  | { type: 'SET_WHATIF'; text: string }
  | { type: 'ACCEPT_SUGGESTION'; id: string }
  | { type: 'REJECT_SUGGESTION'; id: string }
  | { type: 'EDIT_SUGGESTION'; id: string; label: string }
  | { type: 'OPEN_OVERRIDE'; id: string }
  | { type: 'OVERRIDE_SUGGESTION'; id: string; target: string }
  | { type: 'ADD_SUGGESTIONS'; suggestions: Suggestion[] }
  | { type: 'AGENT_PATCH'; id: string; patch: Partial<Agent> }
  | { type: 'AGENT_REQUEST'; id: string; action: AgentAction }
  | { type: 'AGENT_APPROVE'; id: string }
  | { type: 'AGENT_REJECT'; id: string; reason?: string }
  | { type: 'AGENT_PAUSE'; id: string }
  | { type: 'AGENT_RESUME'; id: string }
  | { type: 'AGENT_REDIRECT'; id: string; text: string }
  | { type: 'SPAWN_AGENT'; spec: SpawnSpec }
  | { type: 'RETIRE_AGENT'; id: string }
  | { type: 'CONTROLLER_PATCH'; patch: Partial<ControllerState> }
  | { type: 'SAVE_MEMORY'; memory: Omit<MemoryEvent, 'time'> & { time?: string } }
  | { type: 'LOG'; level: LogLevel; text: string; agent?: string }
  | { type: 'LOG_MANY'; lines: Array<{ level: LogLevel; text: string; agent?: string }> }
  | { type: 'CLEAR_LOGS' }
  | { type: 'TOAST'; toast: Omit<Toast, 'id'> }
  | { type: 'DISMISS_TOAST'; id: string }
  | { type: 'INSPECT_AGENT'; id: string | null }
  | { type: 'SET_MODAL'; modal: ModalKind }
  | { type: 'OPEN_OVERRIDE_MODAL'; id: string }
  | { type: 'OPEN_REDIRECT_MODAL'; id: string }
  | { type: 'SET_MEMORY_LAYER'; on: boolean }
  | { type: 'TOGGLE_SIDEBAR' }
  | { type: 'SET_SIDEBAR'; open: boolean }
  | { type: 'ADD_NOTE'; x: number; y: number }
  | { type: 'REQUEST_REPRO'; paperId: string }
  | { type: 'RUN_BRANCH'; baselineId: string; whatIf: string }
  | { type: 'COMPLETE_RUN'; id: string }
  | { type: 'APPROVE_EXPERIMENT_FIX'; id: string }
  | { type: 'RERUN_FIXED'; id: string }
  | { type: 'MARK_SAVED' }
  | { type: 'JOURNEY_START' }
  | { type: 'JOURNEY_STEP'; step: number; caption: string }
  | { type: 'JOURNEY_DONE' }
  | { type: 'JOURNEY_STOP'; reason: string }
  | {
      type: 'RESET'
      state?: WorkspaceState
      message?: { title: string; detail: string }
    }

/* ------------------------------------------------------------------ *
 * Helpers
 * ------------------------------------------------------------------ */

function nextTime(state: WorkspaceState): string {
  const last = state.logs[state.logs.length - 1]?.time ?? '09:41:00'
  const parts = last.split(':').map((n) => Number(n) || 0)
  const d = new Date(2000, 0, 1, parts[0], parts[1], parts[2] + 3 + (state.revision % 7))
  return d.toTimeString().slice(0, 8)
}

function patchAgent(state: WorkspaceState, id: string, patch: Partial<Agent>): WorkspaceState {
  return { ...state, agents: state.agents.map((a) => (a.id === id ? { ...a, ...patch } : a)) }
}

function patchNode(
  state: WorkspaceState,
  id: string,
  data: RGNodePatch,
  status?: RunStatus,
): WorkspaceState {
  return {
    ...state,
    nodes: state.nodes.map((n) =>
      n.id === id
        ? {
            ...n,
            data: {
              ...n.data,
              ...data,
              ...(data.experiment
                ? { experiment: { ...(n.data.experiment ?? {}), ...data.experiment } as RGNodeData['experiment'] }
                : {}),
              ...(status ? { status } : {}),
            } as RGNodeData,
          }
        : n,
    ),
  }
}

function withLogs(
  state: WorkspaceState,
  entries: Array<{ level: LogLevel; text: string; agent?: string }>,
): WorkspaceState {
  if (!entries.length) return state
  const time = nextTime(state)
  const start = state.logs.length
  const lines: LogLine[] = entries.map((e, i) => ({
    id: `log-${state.revision}-${start}-${i}`,
    time,
    level: e.level,
    text: e.text,
    agent: e.agent,
  }))
  return { ...state, logs: [...state.logs, ...lines].slice(-400) }
}

function withToast(state: WorkspaceState, toast: Omit<Toast, 'id'>): WorkspaceState {
  const t: Toast = {
    id: `toast-${state.revision}-${state.toasts.length}`,
    ...toast,
  }
  return { ...state, toasts: [...state.toasts, t].slice(-3) }
}

function withMemory(state: WorkspaceState, event: MemoryEvent): WorkspaceState {
  if (state.memories.some((m) => m.id === event.id)) return state
  const memories = [...state.memories, event]
  const visible = memories.slice(-7)
  const visibleIds = new Set(visible.map((m) => `mnode-${m.id}`))

  let nodes = [...state.nodes, memoryNode(event, memories.length - 1)]
  nodes = nodes.map((n) => {
    if (n.data.kind !== 'memory') return n
    const idx = visible.findIndex((m) => `mnode-${m.id}` === n.id)
    if (idx === -1) return { ...n, hidden: true }
    return {
      ...n,
      hidden: false,
      position: { x: 24 + idx * 176, y: 970 },
    }
  })

  const edges = state.edges.map((e) =>
    e.data?.kind === 'memory' && !visibleIds.has(e.source) ? { ...e, hidden: true } : e,
  )

  if (event.nodeId && state.nodes.some((n) => n.id === event.nodeId)) {
    edges.push({
      id: `medge-${event.id}`,
      source: `mnode-${event.id}`,
      target: event.nodeId,
      type: 'straight',
      data: { kind: 'memory' },
      hidden: !visibleIds.has(`mnode-${event.id}`),
    })
  }

  return { ...state, memories, nodes, edges }
}

function nextLabSlot(state: WorkspaceState): number | null {
  const used = new Set(
    state.nodes.filter((n) => n.data.kind === 'experiment').map((n) => Math.round(n.position.x)),
  )
  for (const x of LAB_SLOTS) if (!used.has(x)) return x
  return null
}

function materializeEdge(sug: Suggestion, target = sug.target): RGEdge {
  return {
    id: `e-sug-${sug.id}`,
    source: sug.source,
    target,
    label: sug.label,
    type: 'smoothstep',
    data: { kind: sug.kind === 'question→answer' ? 'answer' : 'accepted', suggestionId: sug.id },
  }
}

function acceptSuggestion(state: WorkspaceState, id: string): WorkspaceState {
  const sug = state.suggestions.find((s) => s.id === id)
  if (!sug || sug.status !== 'pending') return state
  if (!state.nodes.some((n) => n.id === sug.source) || !state.nodes.some((n) => n.id === sug.target)) {
    return state
  }
  const suggestions = state.suggestions.map((s) =>
    s.id === id ? { ...s, status: 'accepted' as const } : s,
  )
  const edges = state.edges.some((e) => e.id === `e-sug-${id}`)
    ? state.edges
    : [...state.edges, materializeEdge(sug)]
  const next: WorkspaceState = { ...state, suggestions, edges }
  // A measured answer closes the research question that asked for it.
  return sug.kind === 'question→answer'
    ? patchNode(next, sug.source, { status: 'success', meta: 'answered · linked to measured run' })
    : next
}

function manualMetrics(title: string) {
  return [
    { label: 'Eval loss', value: '1.934', pct: 63, delta: 'relative · illustrative' },
    { label: 'Task accuracy', value: '58.7%', pct: 59, delta: '+2.2 pts vs init', good: true },
    { label: 'Trainable params', value: '0.58%', pct: 6 },
    { label: 'Wall time', value: '36m 12s', pct: 47, hint: title.slice(0, 34) },
  ]
}

function completeRun(state: WorkspaceState, id: string): WorkspaceState {
  const node = state.nodes.find((n) => n.id === id)
  const spec = node?.data.experiment
  if (!node || !spec || !node.data.autoRun) return state
  const mode = node.data.autoRun
  const time = nextTime(state)
  let next: WorkspaceState

  if (mode === 'branch') {
    next = patchNode(
      state,
      id,
      {
        status: 'branch',
        meta: `branch complete · vs ${spec.baselineId ?? 'baseline'}`,
        experiment: {
          ...spec,
          status: 'branch',
          finishedAt: time,
          logs: [...spec.logs, `branch finished · ${spec.metrics.length} metrics captured`],
        },
        autoRun: undefined,
      },
      'branch',
    )
    next = withMemory(next, {
      id: `mem-${id}`,
      kind: 'decision',
      title: 'What-if branch saved',
      detail: `${node.data.title} · ${spec.whatIf ?? 'branch run'} · compared with baseline.`,
      time,
      nodeId: id,
      agent: 'Env & Repro Runner',
    })
    next = patchAgent(next, 'runner', {
      status: 'idle',
      action: 'Branch finished · comparison ready',
      tasks: (next.agents.find((a) => a.id === 'runner')?.tasks ?? 0) + 1,
    })
    next = patchAgent(next, 'cluster', {
      status: 'idle',
      action: 'Branch adds a lower-rank trade-off to the topic',
    })
    next = withToast(next, {
      tone: 'ok',
      title: 'Branch complete',
      detail: 'Baseline and what-if are linked on the canvas.',
    })
  } else {
    next = patchNode(
      state,
      id,
      {
        status: 'success',
        meta: mode === 'rerun' ? 'fix verified · metrics captured' : 'metrics captured · illustrative',
        experiment: {
          ...spec,
          status: 'success',
          finishedAt: time,
          metrics: mode === 'rerun' || spec.baselineId ? loraRunMetrics() : manualMetrics(node.data.title),
          logs: [...spec.logs, 'run finished · metrics are simulated, not reported paper values'],
        },
        autoRun: undefined,
      },
      'success',
    )
    next = withMemory(next, {
      id: `mem-${id}`,
      kind: 'success',
      title: mode === 'rerun' ? 'Fix verified by re-run' : 'Run completed',
      detail: `${node.data.title} · metrics saved to the experiment node.`,
      time,
      nodeId: id,
      agent: 'Env & Repro Runner',
    })
    next = patchAgent(next, 'runner', {
      status: 'idle',
      action: 'Run complete · metrics written',
      tasks: (next.agents.find((a) => a.id === 'runner')?.tasks ?? 0) + 1,
      pending: null,
    })
    next = withToast(next, {
      tone: 'ok',
      title: mode === 'rerun' ? 'Fix verified' : 'Experiment complete',
      detail: 'Metrics are saved on the run node.',
    })
  }

  return withLogs(next, [
    {
      level: 'ok',
      agent: 'Env & Repro Runner',
      text: `${node.data.title} finished · ${node.data.autoRun === 'branch' ? 'branch' : 'metrics'} written to graph`,
    },
  ])
}

/* ------------------------------------------------------------------ *
 * Reducer
 * ------------------------------------------------------------------ */

export function reducer(state: WorkspaceState, action: WorkspaceAction): WorkspaceState {
  switch (action.type) {
    case 'NODES_CHANGE':
      return {
        ...state,
        nodes: applyNodeChangesSafe(action.changes, state.nodes),
        revision: state.revision + 1,
      }

    case 'EDGES_CHANGE':
      return { ...state, edges: applyEdgeChangesSafe(action.changes, state.edges) }

    case 'CONNECT': {
      const { source, target, sourceHandle, targetHandle } = action.connection
      if (!source || !target || source === target) return state
      if (state.edges.some((e) => e.source === source && e.target === target)) return state
      const edge: RGEdge = {
        id: `e-user-${state.revision}`,
        source,
        target,
        sourceHandle: sourceHandle ?? undefined,
        targetHandle: targetHandle ?? undefined,
        type: 'smoothstep',
        data: { kind: 'user' },
      }
      const next = withLogs(
        { ...state, edges: [...state.edges, edge], revision: state.revision + 1 },
        [{ level: 'human', text: `Manual link drawn · ${source} → ${target}` }],
      )
      return withToast(next, { tone: 'info', title: 'Link added', detail: 'Saved to the workspace graph.' })
    }

    case 'ADD_NODES': {
      const known = new Set(state.nodes.map((n) => n.id))
      const nodes = [...state.nodes, ...action.nodes.filter((n) => !known.has(n.id))]
      const knownEdges = new Set(state.edges.map((e) => e.id))
      const edges = [
        ...state.edges,
        ...(action.edges ?? []).filter((e) => !knownEdges.has(e.id)),
      ]
      return {
        ...state,
        nodes,
        edges,
        selectedNodeId: action.select ?? state.selectedNodeId,
        revision: state.revision + 1,
      }
    }

    case 'ADD_EDGES': {
      const known = new Set(state.edges.map((e) => e.id))
      return {
        ...state,
        edges: [...state.edges, ...action.edges.filter((e) => !known.has(e.id))],
      }
    }

    case 'PATCH_NODE':
      return patchNode(state, action.id, action.data, action.status)

    case 'REMOVE_NODES': {
      // React Flow applies its own remove change first, then calls onNodesDelete.
      // Derive ids from the action so suggestions/edges are still cleaned up.
      const requested = new Set(action.ids)
      const protectedIds = new Set(
        state.nodes
          .filter(
            (n) =>
              requested.has(n.id) && (n.data.kind === 'cluster' || n.data.kind === 'topic'),
          )
          .map((n) => n.id),
      )
      const removedIds = new Set([...requested].filter((id) => !protectedIds.has(id)))
      if (!removedIds.size) return state
      const removed = state.nodes.filter((n) => removedIds.has(n.id))
      const touchesEdges = state.edges.some(
        (e) => removedIds.has(e.source) || removedIds.has(e.target),
      )
      const touchesSuggestions = state.suggestions.some(
        (s) => removedIds.has(s.source) || removedIds.has(s.target),
      )
      const cleanedSuggestion = state.suggestions.find(
        (s) => s.id === state.selectedSuggestionId && removedIds.has(s.target),
      )
      if (!removed.length && !touchesEdges && !touchesSuggestions) return state
      const next: WorkspaceState = {
        ...state,
        nodes: state.nodes.filter((n) => !removedIds.has(n.id)),
        edges: state.edges.filter((e) => !removedIds.has(e.source) && !removedIds.has(e.target)),
        suggestions: state.suggestions.filter(
          (s) => !removedIds.has(s.source) && !removedIds.has(s.target),
        ),
        selectedNodeId: removedIds.has(state.selectedNodeId ?? '') ? null : state.selectedNodeId,
        selectedEdgeId: null,
        selectedSuggestionId: cleanedSuggestion ? null : state.selectedSuggestionId,
        revision: state.revision + 1,
      }
      const label = removed.length
        ? removed.map((n) => n.data.title).join(', ').slice(0, 90)
        : `${[...removedIds].join(', ').slice(0, 90)}`
      const logged = withLogs(next, [
        {
          level: 'human',
          text: `Removed ${removed.length || removedIds.size} node${
            (removed.length || removedIds.size) > 1 ? 's' : ''
          } · ${label}`,
        },
      ])
      return withToast(logged, {
        tone: 'warn',
        title: 'Node removed',
        detail: 'Connected links were cleaned up. Memories stay in the timeline.',
      })
    }

    case 'REMOVE_EDGE': {
      const edge = state.edges.find((e) => e.id === action.id)
      return withLogs(
        {
          ...state,
          edges: state.edges.filter((e) => e.id !== action.id),
          selectedEdgeId: null,
        },
        [{ level: 'human', text: `Link removed${edge?.label ? ` · ${edge.label}` : ''}` }],
      )
    }

    case 'SELECT_NODE':
      return {
        ...state,
        selectedNodeId: action.id,
        selectedSuggestionId: null,
        selectedEdgeId: null,
      }

    case 'SELECT_EDGE':
      return {
        ...state,
        selectedEdgeId: action.id,
        selectedSuggestionId: null,
        selectedNodeId: null,
      }

    case 'SELECT_SUGGESTION':
      return {
        ...state,
        selectedSuggestionId: action.id,
        selectedNodeId: null,
        selectedEdgeId: null,
      }

    case 'SET_VIEW': {
      let focusTopic = state.focusTopic
      if (action.view === 'focus' && !focusTopic) {
        focusTopic = 'topic-peft'
      }
      return { ...state, view: action.view, focusTopic }
    }

    case 'SET_SEARCH':
      return { ...state, search: action.q }

    case 'SET_FOCUS_TOPIC':
      return { ...state, focusTopic: action.id }

    case 'HIGHLIGHT':
      return { ...state, highlightId: action.id }

    case 'OPEN_EXPERIMENT':
      return {
        ...state,
        expId: action.id,
        drawer: { open: true, tab: 'experiment' },
        selectedNodeId: action.id,
        selectedSuggestionId: null,
      }

    case 'OPEN_DRAWER':
      return {
        ...state,
        drawer: { open: true, tab: action.tab ?? state.drawer.tab },
      }

    case 'CLOSE_DRAWER':
      return { ...state, drawer: { ...state.drawer, open: false } }

    case 'SET_TAB':
      return { ...state, drawer: { open: true, tab: action.tab } }

    case 'SET_WHATIF':
      return { ...state, whatIf: action.text }

    case 'ACCEPT_SUGGESTION': {
      const sug = state.suggestions.find((s) => s.id === action.id)
      if (!sug || sug.status !== 'pending') return state
      const next = acceptSuggestion(state, action.id)
      const logged = withLogs(next, [
        {
          level: 'ok',
          agent: 'Cluster Architect',
          text: `Accepted link · ${sug.source} → ${sug.target} (${sug.label})`,
        },
      ])
      return withToast(logged, {
        tone: 'ok',
        title: 'Link accepted',
        detail: 'The suggestion is now part of the graph.',
      })
    }

    case 'REJECT_SUGGESTION': {
      const sug = state.suggestions.find((s) => s.id === action.id)
      if (!sug || sug.status !== 'pending') return state
      const next: WorkspaceState = {
        ...state,
        suggestions: state.suggestions.map((s) =>
          s.id === action.id ? { ...s, status: 'rejected' as const } : s,
        ),
        selectedSuggestionId: null,
      }
      const logged = withLogs(next, [
        {
          level: 'human',
          text: `Rejected link · ${sug.label} · ${sug.source} → ${sug.target}`,
        },
      ])
      return withToast(logged, {
        tone: 'warn',
        title: 'Link rejected',
        detail: 'The agent will not re-propose it this session.',
      })
    }

    case 'EDIT_SUGGESTION': {
      const sug = state.suggestions.find((s) => s.id === action.id)
      if (!sug) return state
      const label = action.label.trim() || sug.label
      const suggestions = state.suggestions.map((s) =>
        s.id === action.id ? { ...s, label, status: 'accepted' as const } : s,
      )
      const withEdge = { ...state, suggestions }
      const next = acceptSuggestion(withEdge, action.id)
      return withToast(
        withLogs(next, [
          { level: 'human', text: `Edited & accepted link · ${label}` },
        ]),
        { tone: 'ok', title: 'Link edited', detail: 'Label saved and link accepted.' },
      )
    }

    case 'OPEN_OVERRIDE':
    case 'OPEN_OVERRIDE_MODAL':
      return {
        ...state,
        overrideSuggestionId: action.id,
        modal: 'override',
      }

    case 'OPEN_REDIRECT_MODAL':
      return { ...state, redirectAgentId: action.id, modal: 'redirect' }

    case 'OVERRIDE_SUGGESTION': {
      const sug = state.suggestions.find((s) => s.id === action.id)
      if (!sug) return state
      if (!state.nodes.some((n) => n.id === action.target)) return state
      const already = state.edges.some((e) => e.id === `e-sug-${sug.id}`)
      const suggestions = state.suggestions.map((s) =>
        s.id === action.id
          ? { ...s, status: 'overridden' as const, target: action.target, originalTarget: sug.target }
          : s,
      )
      const edges = already
        ? state.edges.map((e) =>
            e.id === `e-sug-${sug.id}`
              ? { ...e, target: action.target, data: { ...e.data, kind: 'accepted' as const } }
              : e,
          )
        : [...state.edges, materializeEdge(sug, action.target)]
      const next = withLogs(
        {
          ...state,
          suggestions,
          edges,
          modal: null,
          overrideSuggestionId: null,
          selectedSuggestionId: null,
        },
        [{ level: 'human', text: `Overrode link target · ${sug.source} → ${action.target}` }],
      )
      return withToast(next, {
        tone: 'ok',
        title: 'Link overridden',
        detail: 'Your target replaces the agent proposal.',
      })
    }

    case 'ADD_SUGGESTIONS': {
      const known = new Set(state.suggestions.map((s) => s.id))
      return {
        ...state,
        suggestions: [...state.suggestions, ...action.suggestions.filter((s) => !known.has(s.id))],
      }
    }

    case 'AGENT_PATCH':
      return patchAgent(state, action.id, action.patch)

    case 'AGENT_REQUEST': {
      const next = patchAgent(state, action.id, {
        pending: action.action,
        status: 'waiting',
        action: action.action.title,
      })
      return withLogs(next, [
        {
          level: 'warn',
          agent: next.agents.find((a) => a.id === action.id)?.name,
          text: `Human approval requested · ${action.action.title}`,
        },
      ])
    }

    case 'AGENT_APPROVE': {
      const agent = state.agents.find((a) => a.id === action.id)
      const pending = agent?.pending
      if (!agent || !pending) return state
      let next = patchAgent(state, action.id, {
        status: 'idle',
        pending: null,
        action: `Approved · ${pending.title}`,
        tasks: agent.tasks + 1,
      })
      next = withLogs(next, [
        {
          level: 'human',
          text: `Approved ${pending.kind} · ${pending.title}`,
        },
      ])

      const effect = pending.effect
      if (effect.type === 'fix-env') {
        const exp = next.nodes.find((n) => n.id === effect.experimentId)
        const spec = exp?.data.experiment
        if (exp && spec) {
          const env = spec.env.map((step, i) =>
            i === effect.envIndex
              ? { ...step, state: 'fixed' as const, detail: `${effect.fixNote} · applied`, time: '4.1s' }
              : step,
          )
          next = patchNode(
            next,
            effect.experimentId,
            {
              meta: 'fix applied · ready to re-run',
              experiment: {
                ...spec,
                env,
                fix: spec.fix
                  ? { ...spec.fix, approved: true }
                  : { title: effect.fixNote, detail: 'Approved by researcher.', approved: true },
                logs: [...spec.logs, `fix approved · ${effect.fixNote}`],
              },
            },
            'fixed',
          )
          next = withMemory(next, {
            id: effect.memoryId ?? 'mem-approved-f0-fix',
            kind: 'fix',
            title: effect.memoryTitle ?? 'Fix approved · batch 4 + accum 4',
            detail:
              effect.memoryDetail ??
              'Environment patch applied to F0. Re-run becomes available.',
            time: nextTime(next),
            nodeId: effect.experimentId,
            agent: agent.name,
          })
        }
        next = patchAgent(next, action.id, {
          action: `Fix applied · ${effect.fixNote}`,
          status: 'idle',
        })
      } else if (effect.type === 'accept-suggestion') {
        next = acceptSuggestion(next, effect.suggestionId)
      } else if (effect.type === 'run-experiment') {
        const slot = nextLabSlot(next)
        if (slot === null) {
          next = withToast(next, {
            tone: 'warn',
            title: 'Experiment lab is full',
            detail: 'Remove a run or reset the workspace before starting another.',
          })
        } else {
          const id = `exp-manual-${state.revision}`
          const started = nextTime(next)
          const node: RGNode = {
            id,
            type: 'experiment',
            position: { x: slot, y: 644 },
            style: { width: 236 },
            data: {
              kind: 'experiment',
              title: effect.title,
              accent: 'blue',
              status: 'running',
              sim: true,
              topicId: 'topic-lab',
              agent: agent.name,
              meta: 'running · env locked',
              tags: ['scoped', 'manual'],
              experiment: {
                sim: true,
                scope: effect.scope,
                status: 'running',
                seed: 42,
                startedAt: started,
                env: [
                  { label: 'Resolve workspace lock', detail: 'cached · verified hash', state: 'done', time: '0.4s' },
                  { label: 'Install dependencies', detail: 'from lockfile', state: 'done', time: '5.2s' },
                  { label: 'Attach adapters', detail: 'rank 8 · alpha 16', state: 'active', time: '2.1s' },
                  { label: 'Train 1 epoch', detail: '2k rows · seed 42', state: 'pending' },
                ],
                metrics: [],
                logs: ['environment resolved from lockfile', 'adapters attached', 'training · simulated'],
              },
              autoRun: 'manual',
            },
            zIndex: 2,
          }
          next = {
            ...next,
            nodes: [...next.nodes, node],
            edges: [
              ...next.edges,
              {
                id: `e-manual-${id}`,
                source: effect.paperId,
                target: id,
                label: 'scoped run',
                type: 'smoothstep',
                data: { kind: 'link' },
              },
            ],
            expId: id,
            drawer: { open: true, tab: 'experiment' },
            selectedNodeId: id,
          }
          next = withLogs(next, [
            {
              level: 'info',
              agent: agent.name,
              text: `Environment locked · starting ${effect.title}`,
            },
          ])
          next = patchAgent(next, action.id, {
            status: 'running',
            action: `Running ${effect.title}`,
            pending: null,
          })
        }
      } else if (effect.type === 'save-checkpoint') {
        next = { ...next, savedAt: nextTime(next) }
        next = withMemory(next, {
          id: 'mem-checkpoint',
          kind: 'checkpoint',
          title: 'Workspace checkpointed',
          detail: 'Graph, runs and memories saved to a local snapshot.',
          time: nextTime(next),
          agent: agent.name,
        })
      }

      return withToast(next, {
        tone: 'ok',
        title: 'Action approved',
        detail: pending.title,
      })
    }

    case 'AGENT_REJECT': {
      const agent = state.agents.find((a) => a.id === action.id)
      if (!agent?.pending) return state
      const pending = agent.pending
      let next = patchAgent(state, action.id, {
        status: 'rejected',
        pending: null,
        action: `Rejected · ${pending.title}`,
      })
      next = withLogs(next, [
        {
          level: 'human',
          text: `Rejected ${pending.kind} · ${pending.title}${action.reason ? ` — ${action.reason}` : ''}`,
        },
      ])
      next = withMemory(next, {
        id: `mem-reject-${state.revision}`,
        kind: 'decision',
        title: 'Action rejected',
        detail: `${pending.title} was stopped before it touched the workspace.`,
        time: nextTime(next),
        agent: agent.name,
        step: state.journey.step || undefined,
      })
      return withToast(next, {
        tone: 'warn',
        title: 'Action rejected',
        detail: 'The agent stopped and recorded the decision.',
      })
    }

    case 'AGENT_PAUSE': {
      const agent = state.agents.find((a) => a.id === action.id)
      if (!agent) return state
      const next = patchAgent(state, action.id, {
        status: 'paused',
        action: `Paused by researcher · ${agent.action}`,
      })
      return withLogs(next, [
        { level: 'human', text: `Paused ${agent.name}` },
      ])
    }

    case 'AGENT_RESUME': {
      const agent = state.agents.find((a) => a.id === action.id)
      if (!agent) return state
      const next = patchAgent(state, action.id, {
        status: (agent.pending ? 'waiting' : 'idle') as Agent['status'],
        action: agent.pending ? agent.pending.title : 'Resumed · watching the graph',
      })
      return withLogs(next, [
        { level: 'human', text: `Resumed ${agent.name}` },
      ])
    }

    case 'AGENT_REDIRECT': {
      const agent = state.agents.find((a) => a.id === action.id)
      if (!agent) return state
      const text = action.text.trim()
      if (!text) return state
      const next = patchAgent(state, action.id, {
        status: 'thinking',
        pending: null,
        action: `Re-scoped: ${text}`,
        instructions: text,
        reasoning: [
          `Researcher redirect · "${text}"`,
          ...agent.reasoning.filter((r) => !r.startsWith('Researcher redirect')),
        ],
      })
      const logged = withLogs(next, [
        { level: 'human', text: `Redirected ${agent.name} · ${text}` },
      ])
      return withToast(logged, {
        tone: 'info',
        title: 'Agent redirected',
        detail: 'New instruction applied to the next action.',
      })
    }

    case 'SPAWN_AGENT': {
      if (state.agents.some((a) => a.id === action.spec.id)) return state
      const agent: Agent = {
        ...action.spec,
        status: 'idle',
        action: 'Spawned · ready for a task',
        tasks: 0,
        pending: null,
      }
      const next: WorkspaceState = {
        ...state,
        agents: [...state.agents, agent],
        controller: {
          ...state.controller,
          spawns: state.controller.spawns + 1,
          summary: `${agent.name} joined the team. ${state.controller.summary}`,
        },
        revision: state.revision + 1,
      }
      const logged = withLogs(next, [
        {
          level: 'agent',
          agent: 'Controller',
          text: `Spawned specialist · ${agent.name} · ${agent.role}`,
        },
      ])
      return withToast(logged, {
        tone: 'ok',
        title: `${agent.name} spawned`,
        detail: 'The controller handed over an empty task slot.',
      })
    }

    case 'RETIRE_AGENT': {
      const agent = state.agents.find((a) => a.id === action.id)
      if (!agent) return state
      const next: WorkspaceState = {
        ...state,
        agents: state.agents.filter((a) => a.id !== action.id),
        retired: [{ ...agent, status: 'retired' as Agent['status'], pending: null }, ...state.retired].slice(0, 6),
        controller: {
          ...state.controller,
          summary: `${agent.name} retired. The controller keeps its value score in the team record.`,
        },
        inspectingAgentId: state.inspectingAgentId === action.id ? null : state.inspectingAgentId,
        revision: state.revision + 1,
      }
      const logged = withLogs(next, [
        { level: 'agent', agent: 'Controller', text: `Retired specialist · ${agent.name}` },
      ])
      return withToast(logged, {
        tone: 'warn',
        title: `${agent.name} retired`,
        detail: 'Their memories stay in the workspace.',
      })
    }

    case 'CONTROLLER_PATCH':
      return { ...state, controller: { ...state.controller, ...action.patch } }

    case 'SAVE_MEMORY': {
      const time = action.memory.time ?? nextTime(state)
      const event: MemoryEvent = { ...action.memory, time }
      const next = withMemory(state, event)
      if (next === state) return state
      return withLogs(next, [
        {
          level:
            event.kind === 'failure' ? 'error' : event.kind === 'fix' ? 'warn' : 'ok',
          agent: event.agent,
          text: `Memory saved · ${event.title}`,
        },
      ])
    }

    case 'LOG':
      return withLogs(state, [{ level: action.level, text: action.text, agent: action.agent }])

    case 'LOG_MANY':
      return withLogs(state, action.lines)

    case 'CLEAR_LOGS':
      return { ...state, logs: [] }

    case 'TOAST':
      return withToast(state, action.toast)

    case 'DISMISS_TOAST':
      return { ...state, toasts: state.toasts.filter((t) => t.id !== action.id) }

    case 'INSPECT_AGENT':
      return { ...state, inspectingAgentId: action.id }

    case 'SET_MODAL':
      return {
        ...state,
        modal: action.modal,
        overrideSuggestionId: action.modal === 'override' ? state.overrideSuggestionId : null,
        redirectAgentId: action.modal === 'redirect' ? state.redirectAgentId : null,
      }

    case 'SET_MEMORY_LAYER':
      return { ...state, memoryLayer: action.on }

    case 'TOGGLE_SIDEBAR':
      return { ...state, sidebarOpen: !state.sidebarOpen }

    case 'SET_SIDEBAR':
      return { ...state, sidebarOpen: action.open }

    case 'ADD_NOTE': {
      const id = `note-${state.revision}`
      const node: RGNode = {
        id,
        type: 'note',
        position: { x: action.x, y: action.y },
        style: { width: 228 },
        data: {
          kind: 'note',
          title: 'New research note',
          accent: 'zinc',
          meta: 'unlinked · just added',
          tags: ['note'],
          status: 'saved',
          agent: 'Researcher',
          note: 'Empty note — connect it to a source, question or run.',
          topicId: 'topic-attn',
        },
        selected: true,
        zIndex: 2,
      }
      const next = {
        ...state,
        nodes: [...state.nodes, node],
        selectedNodeId: id,
        revision: state.revision + 1,
      }
      return withToast(
        withLogs(next, [{ level: 'human', text: 'Added a note to the canvas' }]),
        { tone: 'info', title: 'Note added', detail: 'Drag a handle to connect it.' },
      )
    }

    case 'REQUEST_REPRO': {
      const paper = state.nodes.find((n) => n.id === action.paperId)
      if (!paper || !['paper', 'question', 'dataset'].includes(paper.data.kind)) {
        return withToast(state, {
          tone: 'warn',
          title: 'Nothing to reproduce',
          detail: 'Select a paper, dataset or question first.',
        })
      }
      const runner = state.agents.find((a) => a.id === 'runner')
      if (!runner) return state
      const actionPayload: AgentAction = {
        id: `act-repro-${state.revision}`,
        title: `Run scoped reproduction · ${paper.data.title.slice(0, 44)}`,
        detail:
          'Resolve the workspace lock, attach rank-8 adapters and train one epoch on a 2k instruction subset. Metrics stay relative and are labelled simulated.',
        kind: 'run',
        risk: 'medium',
        createdAt: nextTime(state),
        effect: {
          type: 'run-experiment',
          paperId: paper.id,
          title: `E · ${paper.data.title.split(':')[0].slice(0, 30)} · scoped`,
          scope: 'Scoped reproduction · Qwen2.5-0.5B-Instruct · 2k rows · rank 8',
        },
      }
      const next = patchAgent(state, 'runner', {
        pending: actionPayload,
        status: 'waiting',
        action: 'Reproduction plan ready · awaiting approval',
      })
      const logged = withLogs(next, [
        {
          level: 'warn',
          agent: 'Env & Repro Runner',
          text: `Approval requested · run scoped reproduction of ${paper.data.title}`,
        },
      ])
      return withToast(
        {
          ...logged,
          drawer: { open: true, tab: 'experiment' as const },
          expId: paper.data.kind === 'experiment' ? paper.id : logged.expId,
        },
        {
          tone: 'info',
          title: 'Reproduction plan queued',
          detail: 'Inspect the agent action, then approve it in the team panel.',
        },
      )
    }

    case 'RUN_BRANCH': {
      const baseline = state.nodes.find((n) => n.id === action.baselineId)
      const baseSpec = baseline?.data.experiment
      if (!baseline || !baseSpec) {
        return withToast(state, {
          tone: 'warn',
          title: 'Pick a baseline run',
          detail: 'Open an experiment with metrics before asking a what-if.',
        })
      }
      const whatIf = action.whatIf.trim()
      if (!whatIf) {
        return withToast(state, {
          tone: 'warn',
          title: 'Describe the change',
          detail: 'Try “rank 4 instead of 8” or “double the epochs”.',
        })
      }
      const slot = nextLabSlot(state)
      if (slot === null) {
        return withToast(state, {
          tone: 'warn',
          title: 'Experiment lab is full',
          detail: 'Remove a run or reset the workspace to branch again.',
        })
      }
      const id = `exp-branch-${state.revision}`
      const started = nextTime(state)
      const baseLabel = baseline.data.title.split('·')[0].trim() || 'baseline'
      const node: RGNode = {
        id,
        type: 'experiment',
        position: { x: slot, y: 644 },
        style: { width: 236 },
        data: {
          kind: 'experiment',
          title: `E02 · what-if · ${whatIf.slice(0, 24)}`,
          accent: 'cyan',
          status: 'running',
          sim: true,
          topicId: 'topic-lab',
          agent: 'Env & Repro Runner',
          meta: 'branching from baseline',
          tags: ['what-if', 'branch'],
          experiment: {
            sim: true,
            scope: `Branch of ${baseLabel} · ${whatIf}`,
            status: 'running',
            whatIf,
            baselineId: baseline.id,
            seed: 42,
            startedAt: started,
            env: [
              { label: 'Clone baseline environment', detail: 'lockfile verified', state: 'done', time: '0.6s' },
              { label: 'Apply what-if', detail: whatIf, state: 'active', time: '2.4s' },
              { label: 'Train 1 epoch', detail: 'same data · same seed', state: 'pending' },
              { label: 'Compare against baseline', detail: baseLabel, state: 'pending' },
            ],
            metrics: branchMetrics(whatIf, baseLabel),
            logs: [
              `branched from ${baseline.id} · ${baseLabel}`,
              `what-if · ${whatIf}`,
              'training branch · simulated',
            ],
          },
          autoRun: 'branch',
        },
        zIndex: 2,
      }
      const next: WorkspaceState = {
        ...state,
        nodes: [...state.nodes, node],
        edges: [
          ...state.edges,
          {
            id: `e-branch-${id}`,
            source: baseline.id,
            target: id,
            label: 'what-if',
            type: 'smoothstep',
            data: { kind: 'link' },
          },
        ],
        expId: id,
        drawer: { open: true, tab: 'experiment' },
        selectedNodeId: id,
        whatIf: '',
        agents: state.agents.map((a) =>
          a.id === 'runner'
            ? { ...a, status: 'running', action: `Branching · ${whatIf}` }
            : a,
        ),
        revision: state.revision + 1,
      }
      const logged = withLogs(next, [
        {
          level: 'info',
          agent: 'Env & Repro Runner',
          text: `What-if branch started · ${whatIf} · baseline ${baseline.id}`,
        },
      ])
      return withToast(logged, {
        tone: 'info',
        title: 'What-if running',
        detail: 'A linked experiment node is being added to the lab.',
      })
    }

    case 'COMPLETE_RUN':
      return completeRun(state, action.id)

    case 'APPROVE_EXPERIMENT_FIX': {
      const node = state.nodes.find((n) => n.id === action.id)
      const spec = node?.data.experiment
      if (!node || !spec || !spec.fix || spec.fix.approved) return state
      const fix = spec.fix
      const failedIndex = spec.env.findIndex((step) => step.state === 'failed')
      const envIndex = failedIndex === -1 ? spec.env.length - 1 : failedIndex
      const env = spec.env.map((step, i) =>
        i === envIndex
          ? { ...step, state: 'fixed' as const, detail: `${fix.title} · applied`, time: '4.1s' }
          : step,
      )
      let next = patchNode(
        state,
        action.id,
        {
          meta: 'fix applied · ready to re-run',
          experiment: {
            ...spec,
            env,
            fix: { ...fix, approved: true },
            logs: [...spec.logs, `fix approved · ${fix.title}`],
          },
        },
        'fixed',
      )
      next = withMemory(next, {
        id: `mem-fix-${action.id}`,
        kind: 'fix',
        title: `Fix approved · ${fix.title}`,
        detail: fix.detail,
        time: nextTime(next),
        nodeId: action.id,
        agent: 'Researcher',
      })
      const runner = next.agents.find((a) => a.id === 'runner')
      if (
        runner?.pending?.effect.type === 'fix-env' &&
        runner.pending.effect.experimentId === action.id
      ) {
        next = patchAgent(next, 'runner', {
          status: 'idle',
          pending: null,
          action: 'Fix approved · re-run is available',
          tasks: runner.tasks + 1,
        })
      }
      const logged = withLogs(next, [
        { level: 'human', text: `Approved fix · ${fix.title} · ${node.data.title}` },
      ])
      return withToast(logged, {
        tone: 'ok',
        title: 'Fix applied',
        detail: 'The failed step is patched. Re-run when you are ready.',
      })
    }

    case 'RERUN_FIXED': {
      const node = state.nodes.find((n) => n.id === action.id)
      const spec = node?.data.experiment
      if (!node || !spec || !spec.fix?.approved) return state
      const started = nextTime(state)
      const next = patchNode(
        state,
        action.id,
        {
          status: 'running',
          meta: 're-running with approved fix',
          experiment: {
            ...spec,
            status: 'running',
            startedAt: started,
            metrics: [],
            env: spec.env.map((step) =>
              step.state === 'fixed'
                ? { ...step, state: 'fixed' as const }
                : { ...step, state: 'done' as const },
            ),
            logs: [...spec.logs, 're-run started with approved fix'],
          },
          autoRun: 'rerun',
        },
        'running',
      )
      return withLogs(next, [
        {
          level: 'info',
          agent: 'Env & Repro Runner',
          text: `Re-running ${node.data.title} with approved fix`,
        },
      ])
    }

    case 'MARK_SAVED': {
      const time = nextTime(state)
      const next = { ...state, savedAt: time }
      return withToast(
        withLogs(next, [{ level: 'ok', text: `Workspace checkpointed · ${time}` }]),
        { tone: 'ok', title: 'Workspace saved', detail: 'Local snapshot updated.' },
      )
    }

    case 'JOURNEY_START': {
      const next: WorkspaceState = {
        ...state,
        journey: { status: 'running', step: 0, caption: 'Assembling the team' },
        controller: {
          ...state.controller,
          autopilot: true,
          summary: 'Demo journey running · human approval gates stay visible.',
        },
        drawer: { open: false, tab: state.drawer.tab },
        search: '',
        selectedSuggestionId: null,
        selectedNodeId: null,
        revision: state.revision + 1,
      }
      const logged = withLogs(next, [
        {
          level: 'agent',
          agent: 'Controller',
          text: 'Demo journey started · 6 steps · human gates enabled',
        },
      ])
      return withToast(logged, {
        tone: 'info',
        title: 'Demo journey started',
        detail: 'Six steps, one continuous graph. You can pause any agent.',
      })
    }

    case 'JOURNEY_STEP': {
      const next: WorkspaceState = {
        ...state,
        journey: { status: 'running', step: action.step, caption: action.caption },
        controller: { ...state.controller, summary: `Step ${action.step}/6 · ${action.caption}` },
        revision: state.revision + 1,
      }
      return withLogs(next, [
        {
          level: 'agent',
          agent: 'Controller',
          text: `Step ${action.step}/6 · ${action.caption}`,
        },
      ])
    }

    case 'JOURNEY_DONE': {
      const time = nextTime(state)
      const next: WorkspaceState = {
        ...state,
        journey: { status: 'done', step: 6, caption: 'Workspace saved · export ready' },
        controller: {
          ...state.controller,
          autopilot: false,
          summary:
            'Loop complete · 1 question answered, 2 runs linked, 1 branch saved. Exportable as Markdown or JSON.',
        },
        savedAt: time,
        revision: state.revision + 1,
      }
      const logged = withLogs(next, [
        { level: 'ok', agent: 'Controller', text: 'Demo journey complete · 6/6 · checkpoint saved' },
      ])
      return withToast(logged, {
        tone: 'ok',
        title: 'Journey complete',
        detail: 'Export the workspace or keep exploring.',
      })
    }

    case 'JOURNEY_STOP': {
      const next: WorkspaceState = {
        ...state,
        journey: { status: 'stopped', step: state.journey.step, caption: action.reason },
        controller: { ...state.controller, autopilot: false, summary: action.reason },
        revision: state.revision + 1,
      }
      const logged = withLogs(next, [
        { level: 'human', agent: 'Controller', text: `Journey stopped · ${action.reason}` },
      ])
      return withToast(logged, {
        tone: 'warn',
        title: 'Journey stopped',
        detail: action.reason,
      })
    }

    case 'RESET': {
      const fresh = action.state ?? createInitialState()
      return withToast(fresh, {
        tone: 'info',
        title: action.message?.title ?? 'Workspace reset',
        detail:
          action.message?.detail ??
          'Seed sources, A0 and F0 are back. Memories cleared.',
      })
    }

    default:
      return state
  }
}

/* ------------------------------------------------------------------ *
 * React Flow helpers (typed wrappers)
 * ------------------------------------------------------------------ */

import { applyEdgeChanges, applyNodeChanges } from '@xyflow/react'

function applyNodeChangesSafe(changes: NodeChange<RGNode>[], nodes: RGNode[]): RGNode[] {
  return applyNodeChanges(changes, nodes) as RGNode[]
}

function applyEdgeChangesSafe(changes: EdgeChange<RGEdge>[], edges: RGEdge[]): RGEdge[] {
  return applyEdgeChanges(changes, edges) as RGEdge[]
}

export { nowTime }
