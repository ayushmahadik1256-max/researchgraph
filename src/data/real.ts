import type {
  Agent,
  ControllerState,
  LogLine,
  MemoryEvent,
  RGEdge,
  RGNode,
  Suggestion,
  ViewMode,
  WorkspaceState,
} from '../types'
import { memoryNode, nowTime, seedAgents } from './seed'

/* ------------------------------------------------------------------ *
 * A clean, Neon-backed workspace. No demo seed nodes.
 * ------------------------------------------------------------------ */

function emptyAgents(): Agent[] {
  return seedAgents().map((agent) => {
    const idle =
      agent.id === 'lit'
        ? 'No sources yet · add one to begin'
        : agent.id === 'cluster'
          ? 'Waiting for sources to cluster'
          : agent.id === 'runner'
            ? 'No reproduction queued'
            : 'Watching for failures'
    return {
      ...agent,
      status: 'idle',
      action: idle,
      tasks: 0,
      pending: null,
    }
  })
}

export function createRealState(username: string): WorkspaceState {
  const controller: ControllerState = {
    summary: `New Neon workspace for ${username}. Add a real paper, dataset, code repo, question or note to begin.`,
    autopilot: false,
    spawns: 0,
  }
  const welcome: LogLine = {
    id: 'log-neon-welcome',
    time: nowTime(),
    level: 'human',
    text: `Workspace created for ${username} · Neon-backed · waiting for the first source`,
  }

  return {
    nodes: [],
    edges: [],
    suggestions: [],
    agents: emptyAgents(),
    retired: [],
    controller,
    memories: [],
    logs: [welcome],
    view: 'graph',
    focusTopic: null,
    search: '',
    selectedNodeId: null,
    selectedEdgeId: null,
    selectedSuggestionId: null,
    highlightId: null,
    journey: { status: 'idle', step: 0, caption: '' },
    drawer: { open: false, tab: 'experiment' },
    expId: null,
    whatIf: '',
    inspectingAgentId: null,
    redirectAgentId: null,
    overrideSuggestionId: null,
    modal: null,
    toasts: [],
    memoryLayer: true,
    sidebarOpen: true,
    savedAt: null,
    revision: 0,
  }
}

/* ------------------------------------------------------------------ *
 * Hydration — defensive, because the JSONB payload comes back from a DB.
 * ------------------------------------------------------------------ */

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function isView(value: unknown): value is ViewMode {
  return value === 'graph' || value === 'focus' || value === 'list'
}

function isNode(value: unknown): value is RGNode {
  if (!isRecord(value)) return false
  if (typeof value.id !== 'string' || !value.id) return false
  if (!isRecord(value.position)) return false
  if (typeof value.position.x !== 'number' || typeof value.position.y !== 'number') return false
  if (!isRecord(value.data)) return false
  if (typeof value.data.kind !== 'string' || typeof value.data.title !== 'string') return false
  if (typeof value.data.accent !== 'string') return false
  return true
}

function cleanNode(node: RGNode): RGNode {
  const { highlighted, dimmed, emphasis, spark, ...data } = node.data
  void highlighted
  void dimmed
  void emphasis
  void spark

  return {
    id: node.id,
    type: node.type,
    position: { x: node.position.x, y: node.position.y },
    style: node.style,
    data,
    zIndex: node.zIndex,
    hidden: node.hidden,
    draggable: node.draggable,
    selectable: node.selectable,
    connectable: node.connectable,
  }
}

function isEdge(value: unknown): value is RGEdge {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.source === 'string' &&
    typeof value.target === 'string'
  )
}

function cleanEdge(edge: RGEdge): RGEdge {
  return {
    id: edge.id,
    source: edge.source,
    target: edge.target,
    type: edge.type,
    label: edge.label,
    data: edge.data,
    style: edge.style,
    animated: edge.animated,
    hidden: edge.hidden,
  }
}

function normalizeAgent(agent: Agent): Agent {
  if (agent.status === 'running' || agent.status === 'thinking') {
    return {
      ...agent,
      status: 'idle',
      action: 'Restored after reload · review before continuing',
      pending: agent.pending ?? null,
    }
  }
  return { ...agent, pending: agent.pending ?? null }
}

function memoryList(value: unknown): MemoryEvent[] | null {
  if (!Array.isArray(value)) return null
  return value.filter((m): m is MemoryEvent => {
    if (!isRecord(m)) return false
    return (
      typeof m.id === 'string' &&
      typeof m.kind === 'string' &&
      typeof m.title === 'string' &&
      typeof m.detail === 'string' &&
      typeof m.time === 'string'
    )
  })
}

function suggestionList(value: unknown): Suggestion[] | null {
  if (!Array.isArray(value)) return null
  return value.filter((s): s is Suggestion => {
    if (!isRecord(s)) return false
    return (
      typeof s.id === 'string' &&
      typeof s.source === 'string' &&
      typeof s.target === 'string' &&
      typeof s.label === 'string' &&
      typeof s.rationale === 'string' &&
      typeof s.status === 'string'
    )
  })
}

function logList(value: unknown): LogLine[] | null {
  if (!Array.isArray(value)) return null
  return value.filter((line): line is LogLine => {
    if (!isRecord(line)) return false
    return (
      typeof line.id === 'string' &&
      typeof line.time === 'string' &&
      typeof line.level === 'string' &&
      typeof line.text === 'string'
    )
  })
}

export function hydrateRealState(
  base: WorkspaceState,
  rawState: unknown,
  savedAt?: string | null,
): WorkspaceState {
  if (!isRecord(rawState)) {
    return savedAt ? { ...base, savedAt } : base
  }

  const raw = rawState

  const storedNodes = Array.isArray(raw.nodes)
    ? raw.nodes.filter(isNode).map(cleanNode).filter((n) => n.data.kind !== 'memory')
    : []
  const memories = memoryList(raw.memories)
  const nodes = storedNodes
  const memoryNodes =
    memories && memories.length
      ? memories.slice(-7).map((memory, index) => memoryNode(memory, index))
      : []
  const allNodes = [...nodes, ...memoryNodes]
  const nodeIds = new Set(allNodes.map((n) => n.id))

  const edges = Array.isArray(raw.edges)
    ? raw.edges
        .filter(isEdge)
        .map(cleanEdge)
        .filter((edge) => nodeIds.has(edge.source) && nodeIds.has(edge.target))
    : []

  const suggestions = (suggestionList(raw.suggestions) ?? []).filter(
    (s) => nodeIds.has(s.source) && nodeIds.has(s.target),
  )

  const agents =
    Array.isArray(raw.agents) && raw.agents.length
      ? (raw.agents.filter(isRecord) as unknown as Agent[]).map(normalizeAgent)
      : base.agents

  const retired = Array.isArray(raw.retired)
    ? (raw.retired.filter(isRecord) as unknown as Agent[]).map(normalizeAgent)
    : []

  const controller: ControllerState = isRecord(raw.controller)
    ? {
        summary:
          typeof raw.controller.summary === 'string'
            ? raw.controller.summary
            : base.controller.summary,
        autopilot: raw.controller.autopilot === true,
        spawns: typeof raw.controller.spawns === 'number' ? raw.controller.spawns : 0,
      }
    : base.controller

  const logs = logList(raw.logs) ?? base.logs
  const focusTopic =
    typeof raw.focusTopic === 'string' && nodeIds.has(raw.focusTopic) ? raw.focusTopic : null

  const expId =
    typeof raw.expId === 'string' && nodeIds.has(raw.expId) ? raw.expId : null

  return {
    ...base,
    nodes: allNodes,
    edges,
    suggestions,
    agents: agents.length ? agents : base.agents,
    retired,
    controller,
    memories: memories ?? [],
    logs: logs.slice(-400),
    view: isView(raw.view) ? raw.view : base.view,
    focusTopic,
    search: '',
    selectedNodeId: null,
    selectedEdgeId: null,
    selectedSuggestionId: null,
    highlightId: null,
    journey: { status: 'idle', step: 0, caption: '' },
    drawer: { open: false, tab: 'experiment' },
    expId,
    whatIf: typeof raw.whatIf === 'string' ? raw.whatIf : '',
    inspectingAgentId: null,
    redirectAgentId: null,
    overrideSuggestionId: null,
    modal: null,
    toasts: [],
    memoryLayer: raw.memoryLayer !== false,
    sidebarOpen: raw.sidebarOpen !== false,
    savedAt: savedAt ?? null,
    revision: typeof raw.revision === 'number' ? raw.revision : 0,
  }
}
