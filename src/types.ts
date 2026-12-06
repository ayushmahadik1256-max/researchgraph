import type { Edge, Node } from '@xyflow/react'

/* ------------------------------------------------------------------ *
 * Node model
 * ------------------------------------------------------------------ */

export type NodeKind =
  | 'paper'
  | 'dataset'
  | 'code'
  | 'note'
  | 'question'
  | 'experiment'
  | 'memory'
  | 'topic'
  | 'cluster'

export type Accent = 'amber' | 'emerald' | 'cyan' | 'violet' | 'blue' | 'rose' | 'zinc'

export type RunStatus =
  | 'queued'
  | 'reading'
  | 'ready'
  | 'running'
  | 'success'
  | 'reproduced'
  | 'failed'
  | 'fixed'
  | 'branch'
  | 'saved'

export type MemoryKind = 'success' | 'failure' | 'fix' | 'decision' | 'checkpoint'

export type Metric = {
  label: string
  value: string
  /** 0–100, used for the relative bar. */
  pct: number
  delta?: string
  good?: boolean
  hint?: string
}

export type EnvStep = {
  label: string
  detail?: string
  state: 'done' | 'active' | 'pending' | 'failed' | 'fixed'
  time?: string
}

export type ExperimentSpec = {
  sim: true
  scope: string
  status: 'running' | 'success' | 'failed' | 'branch'
  whatIf?: string
  baselineId?: string
  env: EnvStep[]
  fix?: { title: string; detail: string; approved: boolean }
  metrics: Metric[]
  logs: string[]
  seed: number
  startedAt?: string
  finishedAt?: string
}

export type RGNodeData = {
  kind: NodeKind
  title: string
  subtitle?: string
  source?: string
  sourceHref?: string
  authors?: string
  year?: string
  venue?: string
  abstract?: string
  meta?: string
  tags?: string[]
  status?: RunStatus
  accent: Accent
  topicId?: string
  agent?: string
  sim?: boolean
  memoryKind?: MemoryKind
  experiment?: ExperimentSpec
  question?: string
  scope?: string
  /** free-form body used by notes and finding cards */
  note?: string
  /** cluster decor */
  count?: number
  /** transient visual state, injected by the canvas */
  spark?: boolean
  highlighted?: boolean
  dimmed?: boolean
  emphasis?: 'suggested' | 'selected' | null
  /** when set, a running experiment completes on a timer */
  autoRun?: 'manual' | 'branch' | 'rerun'
}

export type RGNode = Node<RGNodeData>

/** A patch may update only the part of an experiment spec that changed. */
export type RGNodePatch = Omit<Partial<RGNodeData>, 'experiment'> & {
  experiment?: Partial<ExperimentSpec>
}

export type EdgeKind = 'link' | 'suggested' | 'accepted' | 'user' | 'memory' | 'answer'

export type RGEdgeData = {
  suggestionId?: string
  kind?: EdgeKind
  rationale?: string
  originalTarget?: string
}

export type RGEdge = Edge<RGEdgeData>

/* ------------------------------------------------------------------ *
 * Agents
 * ------------------------------------------------------------------ */

export type AgentStatus =
  | 'idle'
  | 'thinking'
  | 'running'
  | 'waiting'
  | 'paused'
  | 'done'
  | 'rejected'
  | 'retired'

export type AgentIcon =
  | 'book'
  | 'network'
  | 'terminal'
  | 'bug'
  | 'sparkles'
  | 'chart'
  | 'shield'
  | 'flask'

export type AgentEffect =
  | { type: 'none' }
  | { type: 'accept-suggestion'; suggestionId: string }
  | {
      type: 'fix-env'
      experimentId: string
      envIndex: number
      fixNote: string
      memoryId?: string
      memoryTitle?: string
      memoryDetail?: string
    }
  | { type: 'run-experiment'; paperId: string; title: string; scope: string }
  | { type: 'save-checkpoint' }

export type AgentAction = {
  id: string
  title: string
  detail: string
  kind: 'read' | 'write' | 'run' | 'fix' | 'link'
  risk: 'low' | 'medium' | 'high'
  effect: AgentEffect
  createdAt: string
}

export type Agent = {
  id: string
  name: string
  role: string
  icon: AgentIcon
  accent: Accent
  status: AgentStatus
  action: string
  reasoning: string[]
  score: number
  tasks: number
  pending: AgentAction | null
  instructions?: string
}

export type SpawnSpec = Pick<
  Agent,
  'id' | 'name' | 'role' | 'icon' | 'accent' | 'reasoning' | 'score'
>

/* ------------------------------------------------------------------ *
 * Suggestions / memory / logs
 * ------------------------------------------------------------------ */

export type SuggestionStatus = 'pending' | 'accepted' | 'rejected' | 'overridden'

export type Suggestion = {
  id: string
  source: string
  target: string
  label: string
  rationale: string
  kind: 'source→topic' | 'question→answer' | 'link'
  status: SuggestionStatus
  createdBy: string
  originalTarget?: string
}

export type MemoryEvent = {
  id: string
  kind: MemoryKind
  title: string
  detail: string
  time: string
  nodeId?: string
  agent?: string
  step?: number
}

export type LogLevel = 'info' | 'ok' | 'warn' | 'error' | 'agent' | 'human'

export type LogLine = {
  id: string
  time: string
  level: LogLevel
  text: string
  agent?: string
}

export type ToastTone = 'ok' | 'info' | 'warn' | 'error'

export type Toast = {
  id: string
  title: string
  detail?: string
  tone: ToastTone
}

/* ------------------------------------------------------------------ *
 * Workspace
 * ------------------------------------------------------------------ */

export type ViewMode = 'graph' | 'focus' | 'list'
export type DrawerTab = 'experiment' | 'console' | 'memory'
export type ModalKind = 'export' | 'override' | 'redirect' | 'reset' | null
export type JourneyStatus = 'idle' | 'running' | 'done' | 'stopped'

export type JourneyState = {
  status: JourneyStatus
  step: number
  caption: string
}

export type ControllerState = {
  summary: string
  autopilot: boolean
  spawns: number
}

export type DrawerState = {
  open: boolean
  tab: DrawerTab
}

export type WorkspaceState = {
  nodes: RGNode[]
  edges: RGEdge[]
  suggestions: Suggestion[]
  agents: Agent[]
  retired: Agent[]
  controller: ControllerState
  memories: MemoryEvent[]
  logs: LogLine[]
  view: ViewMode
  focusTopic: string | null
  search: string
  selectedNodeId: string | null
  selectedEdgeId: string | null
  selectedSuggestionId: string | null
  highlightId: string | null
  journey: JourneyState
  drawer: DrawerState
  expId: string | null
  whatIf: string
  inspectingAgentId: string | null
  redirectAgentId: string | null
  overrideSuggestionId: string | null
  modal: ModalKind
  toasts: Toast[]
  memoryLayer: boolean
  sidebarOpen: boolean
  savedAt: string | null
  revision: number
}
