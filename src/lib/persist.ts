import type {
  Agent,
  ControllerState,
  LogLine,
  MemoryEvent,
  RGEdge,
  RGNode,
  RGNodeData,
  Suggestion,
  ViewMode,
  WorkspaceState,
} from '../types'

export type WorkspaceSnapshot = {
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
  memoryLayer: boolean
  sidebarOpen: boolean
  expId: string | null
  whatIf: string
}

function cleanData(data: RGNodeData): RGNodeData {
  const { highlighted, dimmed, emphasis, spark, ...rest } = data
  void highlighted
  void dimmed
  void emphasis
  void spark
  return rest
}

function cleanNode(node: RGNode): RGNode {
  return {
    id: node.id,
    type: node.type,
    position: { x: node.position.x, y: node.position.y },
    style: node.style,
    data: cleanData(node.data),
    zIndex: node.zIndex,
    hidden: node.hidden,
    draggable: node.draggable,
    selectable: node.selectable,
    connectable: node.connectable,
  }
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

/**
 * Only persist durable workspace content. Toasts, modals, search focus,
 * highlight state and the demo journey are intentionally session-local.
 */
export function toSnapshot(state: WorkspaceState): WorkspaceSnapshot {
  return {
    nodes: state.nodes.map(cleanNode),
    edges: state.edges.map(cleanEdge),
    suggestions: state.suggestions,
    agents: state.agents,
    retired: state.retired,
    controller: state.controller,
    memories: state.memories.slice(-500),
    logs: state.logs.slice(-400),
    view: state.view,
    focusTopic: state.focusTopic,
    memoryLayer: state.memoryLayer,
    sidebarOpen: state.sidebarOpen,
    expId: state.expId,
    whatIf: state.whatIf,
  }
}

export function snapshotJson(state: WorkspaceState): string {
  return JSON.stringify(toSnapshot(state))
}
