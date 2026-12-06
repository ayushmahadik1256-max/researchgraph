import { useCallback, useEffect, useMemo, useRef, useState, type Dispatch } from 'react'
import {
  Background,
  BackgroundVariant,
  MarkerType,
  MiniMap,
  ReactFlow,
  type NodeTypes,
  type ReactFlowInstance,
} from '@xyflow/react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  Crosshair,
  FilePlus2,
  History,
  Maximize2,
  Pencil,
  Plus,
  RotateCcw,
  Sparkles,
  StopCircle,
  Trash2,
  Wand2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'
import type { RGEdge, RGNode, WorkspaceState } from '../../types'
import type { WorkspaceAction } from '../../state/reducer'
import {
  ACCENTS,
  Button,
  IconButton,
  KIND_META,
  StatusPill,
  cx,
} from '../ui/primitives'
import {
  ClusterNode,
  ExperimentNode,
  MemoryNode,
  QuestionNode,
  StandardNode,
  TopicNode,
} from './nodes'

const nodeTypes = {
  paper: StandardNode,
  dataset: StandardNode,
  code: StandardNode,
  note: StandardNode,
  question: QuestionNode,
  experiment: ExperimentNode,
  memory: MemoryNode,
  topic: TopicNode,
  cluster: ClusterNode,
} as unknown as NodeTypes

const LABEL_STYLE = {
  fill: '#a1a1aa',
  fontSize: 9,
  fontFamily: 'Geist Mono, monospace',
  letterSpacing: '0.02em',
}
const LABEL_BG = { fill: '#0b0b0e', fillOpacity: 0.92 }
const LABEL_PADDING: [number, number] = [5, 3]

type Props = {
  state: WorkspaceState
  dispatch: Dispatch<WorkspaceAction>
  focusReq: { id: string; nonce: number } | null
  onStartJourney: () => void
  onStopJourney: () => void
  mode?: 'demo' | 'real'
  onAddSource?: () => void
}

export default function GraphCanvas({
  state,
  dispatch,
  focusReq,
  onStartJourney,
  onStopJourney,
  mode = 'demo',
  onAddSource,
}: Props) {
  const wrapperRef = useRef<HTMLDivElement>(null)
  const [rf, setRf] = useState<ReactFlowInstance<RGNode, RGEdge> | null>(null)
  const [zoom, setZoom] = useState(0.8)
  const [trayOpen, setTrayOpen] = useState(false)
  const [editing, setEditing] = useState<string | null>(null)
  const [editLabel, setEditLabel] = useState('')
  const [hudClosed, setHudClosed] = useState(false)

  const topicFocus = state.view === 'focus' ? state.focusTopic : null
  const pendingSuggestions = state.suggestions.filter((s) => s.status === 'pending')
  const selectedSuggestion = state.suggestions.find((s) => s.id === state.selectedSuggestionId)
  const selectedNode = state.nodes.find((n) => n.id === state.selectedNodeId)
  const selectedEdge = state.edges.find((e) => e.id === state.selectedEdgeId)
  const hasContent = state.nodes.some(
    (n) => !['cluster', 'topic', 'memory'].includes(n.data.kind),
  )

  useEffect(() => {
    setHudClosed(false)
  }, [state.journey.status])

  /* -------------------------------------------------------------- *
   * Node + edge decoration (selection, focus, suggested links)
   * -------------------------------------------------------------- */
  const nodes = useMemo(() => {
    const involved = new Set<string>()
    if (selectedSuggestion) {
      involved.add(selectedSuggestion.source)
      involved.add(selectedSuggestion.target)
    }
    const counts = new Map<string, number>()
    for (const n of state.nodes) {
      if (n.data.kind === 'topic' || n.data.kind === 'cluster') continue
      const t = n.data.topicId
      if (t) counts.set(t, (counts.get(t) ?? 0) + 1)
    }

    return state.nodes.map((n) => {
      const isCluster = n.data.kind === 'cluster'
      const isTopic = n.data.kind === 'topic'
      const hideForMemory =
        !state.memoryLayer &&
        (n.data.kind === 'memory' || n.id === 'topic-memory' || n.id === 'cluster-memory')

      let dimmed = false
      if (topicFocus) {
        dimmed = isCluster
          ? n.data.topicId !== topicFocus
          : isTopic
            ? n.id !== topicFocus
            : n.data.topicId !== topicFocus && n.id !== topicFocus
      }

      return {
        ...n,
        hidden: n.hidden || hideForMemory,
        deletable: !isCluster && !isTopic,
        selectable: !isCluster && !isTopic,
        selected: n.id === state.selectedNodeId,
        data: {
          ...n.data,
          dimmed,
          count: isTopic ? counts.get(n.id) ?? 0 : n.data.count,
          emphasis: involved.has(n.id) ? ('suggested' as const) : null,
          highlighted: state.highlightId === n.id,
        },
      }
    })
  }, [state.nodes, state.highlightId, state.memoryLayer, topicFocus, selectedSuggestion, state.selectedNodeId])

  const edges = useMemo(() => {
    const base: RGEdge[] = state.edges.map((e) => {
      const kind = e.data?.kind
      if (kind === 'memory') {
        return {
          ...e,
          hidden: e.hidden || !state.memoryLayer,
          className: 'edge-memory',
          label: undefined,
          deletable: true,
          style: { stroke: '#A78BFA', strokeOpacity: 0.32, strokeWidth: 1, strokeDasharray: '2 5' },
        }
      }
      return {
        ...e,
        hidden: e.hidden,
        className:
          kind === 'answer'
            ? 'edge-answer'
            : kind === 'accepted'
              ? 'edge-accepted'
              : kind === 'user'
                ? 'edge-user'
                : undefined,
        labelStyle: LABEL_STYLE,
        labelBgStyle: LABEL_BG,
        labelBgPadding: LABEL_PADDING,
        labelBgBorderRadius: 4,
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: kind === 'answer' ? '#34D399' : kind === 'user' ? '#22D3EE' : '#3f3f46',
          width: 13,
          height: 13,
        },
      }
    })

    const suggested: RGEdge[] = pendingSuggestions.map((s) => ({
      id: `sug-edge-${s.id}`,
      source: s.source,
      target: s.target,
      type: 'smoothstep',
      label: s.label,
      className: 'edge-suggested',
      deletable: false,
      data: { kind: 'suggested' as const, suggestionId: s.id },
      labelStyle: { ...LABEL_STYLE, fill: '#FBBF24' },
      labelBgStyle: LABEL_BG,
      labelBgPadding: LABEL_PADDING,
      labelBgBorderRadius: 4,
      markerEnd: { type: MarkerType.ArrowClosed, color: '#FBBF24', width: 13, height: 13 },
    }))

    return [...base, ...suggested]
  }, [state.edges, state.memoryLayer, pendingSuggestions])

  /* -------------------------------------------------------------- *
   * Viewport choreography
   * -------------------------------------------------------------- */
  const fitAll = useCallback(() => {
    rf?.fitView({ padding: 0.16, duration: 650, maxZoom: 0.92 })
  }, [rf])

  useEffect(() => {
    if (!focusReq || !rf) return
    const timer = window.setTimeout(() => {
      rf.fitView({
        nodes: [{ id: focusReq.id }],
        padding: 2.2,
        duration: 750,
        maxZoom: 1.15,
      })
    }, 120)
    return () => window.clearTimeout(timer)
  }, [focusReq, rf])

  useEffect(() => {
    if (!rf) return
    if (state.view === 'graph') {
      const timer = window.setTimeout(() => fitAll(), 100)
      return () => window.clearTimeout(timer)
    }
    if (state.view === 'focus' && state.focusTopic) {
      const related = state.nodes
        .filter((n) => n.data.topicId === state.focusTopic || n.id === state.focusTopic)
        .map((n) => ({ id: n.id }))
      const timer = window.setTimeout(() => {
        if (related.length) {
          rf.fitView({ nodes: related, padding: 0.28, duration: 700, maxZoom: 1.05 })
        }
      }, 120)
      return () => window.clearTimeout(timer)
    }
  }, [state.view, state.focusTopic, rf, fitAll])

  /* -------------------------------------------------------------- *
   * Interactions
   * -------------------------------------------------------------- */
  const addNote = () => {
    const rect = wrapperRef.current?.getBoundingClientRect()
    if (!rect || !rf) return
    const point = rf.screenToFlowPosition({
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    })
    dispatch({ type: 'ADD_NOTE', x: point.x - 114, y: point.y - 60 })
  }

  const focusTopic = (topicId: string | undefined) => {
    if (!topicId) return
    dispatch({ type: 'SET_FOCUS_TOPIC', id: topicId })
    dispatch({ type: 'SET_VIEW', view: 'focus' })
    dispatch({ type: 'SELECT_NODE', id: null })
  }

  const requestRepro = (node: RGNode) => {
    let paperId = node.id
    if (node.data.kind === 'question') {
      paperId = state.nodes.some((n) => n.id === 'paper-lora')
        ? 'paper-lora'
        : state.nodes.some((n) => n.id === 'paper-attention')
          ? 'paper-attention'
          : node.id
    }
    dispatch({ type: 'REQUEST_REPRO', paperId })
  }

  const quickActions = selectedNode
    ? (() => {
        const kind = selectedNode.data.kind
        const actions: Array<{
          label: string
          icon: React.ElementType
          onClick: () => void
          primary?: boolean
          external?: string
        }> = []
        if (kind === 'paper' || kind === 'question' || kind === 'dataset') {
          actions.push({
            label: kind === 'question' ? 'Answer with a run' : 'Run scoped reproduction',
            icon: Sparkles,
            onClick: () => requestRepro(selectedNode),
            primary: true,
          })
        }
        if (kind === 'experiment') {
          actions.push({
            label: 'Open metrics',
            icon: Maximize2,
            onClick: () => dispatch({ type: 'OPEN_EXPERIMENT', id: selectedNode.id }),
            primary: true,
          })
          const exp = selectedNode.data.experiment
          if (exp?.fix?.approved && selectedNode.data.status !== 'success') {
            actions.push({
              label: 'Re-run with fix',
              icon: RotateCcw,
              onClick: () => dispatch({ type: 'RERUN_FIXED', id: selectedNode.id }),
            })
          } else {
            actions.push({
              label: 'Branch a what-if',
              icon: Sparkles,
              onClick: () => dispatch({ type: 'OPEN_EXPERIMENT', id: selectedNode.id }),
            })
          }
        }
        if (kind === 'memory') {
          actions.push({
            label: 'Open timeline',
            icon: History,
            onClick: () => dispatch({ type: 'OPEN_DRAWER', tab: 'memory' }),
            primary: true,
          })
          const event = state.memories.find((m) => `mnode-${m.id}` === selectedNode.id)
          if (event?.nodeId) {
            actions.push({
              label: 'Jump to source',
              icon: ArrowUpRight,
              onClick: () => dispatch({ type: 'HIGHLIGHT', id: event.nodeId! }),
            })
          }
        }
        if (selectedNode.data.sourceHref) {
          actions.push({
            label: 'Open source',
            icon: ArrowUpRight,
            onClick: () => undefined,
            external: selectedNode.data.sourceHref,
          })
        }
        if (kind !== 'topic') {
          actions.push({
            label: 'Focus topic',
            icon: Crosshair,
            onClick: () => focusTopic(selectedNode.data.topicId),
          })
        }
        return actions
      })()
    : []

  const linkCount = selectedNode
    ? state.edges.filter((e) => e.source === selectedNode.id || e.target === selectedNode.id).length
    : 0

  const editingSuggestion = state.suggestions.find((s) => s.id === editing)

  /* -------------------------------------------------------------- *
   * Render
   * -------------------------------------------------------------- */
  return (
    <div ref={wrapperRef} className="relative h-full w-full overflow-hidden bg-canvas">
      <ReactFlow<RGNode, RGEdge>
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onInit={(instance) => {
          setRf(instance)
          setZoom(instance.getZoom())
          window.setTimeout(() => instance.fitView({ padding: 0.16, maxZoom: 0.92, duration: 0 }), 60)
        }}
        fitView
        fitViewOptions={{ padding: 0.16, maxZoom: 0.92 }}
        minZoom={0.22}
        maxZoom={1.6}
        onMove={(_, vp) => setZoom(vp.zoom)}
        onNodesChange={(changes) => dispatch({ type: 'NODES_CHANGE', changes })}
        onEdgesChange={(changes) => dispatch({ type: 'EDGES_CHANGE', changes })}
        onConnect={(connection) => dispatch({ type: 'CONNECT', connection })}
        onNodeClick={(_, node) => {
          const kind = node.data.kind
          if (kind === 'topic') {
            focusTopic(node.id)
            return
          }
          dispatch({ type: 'SELECT_NODE', id: node.id })
          if (kind === 'experiment') {
            dispatch({ type: 'OPEN_EXPERIMENT', id: node.id })
          }
        }}
        onEdgeClick={(_, edge) => {
          const suggestionId = edge.data?.suggestionId
          if (suggestionId) {
            dispatch({ type: 'SELECT_SUGGESTION', id: suggestionId })
          } else {
            dispatch({ type: 'SELECT_EDGE', id: edge.id })
          }
        }}
        onPaneClick={() => {
          dispatch({ type: 'SELECT_NODE', id: null })
          dispatch({ type: 'SELECT_SUGGESTION', id: null })
          dispatch({ type: 'SELECT_EDGE', id: null })
        }}
        onNodesDelete={(deleted) =>
          dispatch({ type: 'REMOVE_NODES', ids: deleted.map((n) => n.id) })
        }
        onEdgesDelete={(deleted) =>
          deleted.forEach((e) => {
            if (e.data?.kind !== 'suggested' && e.data?.kind !== 'memory') {
              dispatch({ type: 'REMOVE_EDGE', id: e.id })
            }
          })
        }
        deleteKeyCode={['Backspace', 'Delete']}
        selectionOnDrag
        panOnDrag={[1, 2]}
        zoomOnDoubleClick={false}
        className="[&_.react-flow__pane]:bg-transparent"
        proOptions={{ hideAttribution: false }}
      >
        <Background id="dot-grid" variant={BackgroundVariant.Dots} color="#27272A" gap={26} size={1.15} />
        <MiniMap
          pannable
          zoomable={false}
          position="bottom-right"
          nodeColor={(n) => {
            const node = n as RGNode
            if (node.data.kind === 'cluster') return 'transparent'
            if (node.data.kind === 'topic') return '#3F3F46'
            return ACCENTS[node.data.accent].hex
          }}
          nodeStrokeWidth={0}
          maskColor="rgba(9,9,11,0.72)"
          style={{ width: 142, height: 92, margin: 14, bottom: 12, right: 12 }}
        />
      </ReactFlow>

      {/* vignette + tint */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(90% 70% at 50% 0%, rgba(251,191,36,0.018), transparent 55%), radial-gradient(70% 70% at 100% 100%, rgba(34,211,238,0.02), transparent 60%)',
        }}
      />

      {/* first real source */}
      {mode === 'real' && !hasContent ? (
        <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center p-6">
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-auto w-full max-w-[420px] rounded-xl border border-line bg-[#0E0E11]/95 p-5 text-center shadow-panel backdrop-blur-md"
          >
            <span className="mx-auto grid h-9 w-9 place-items-center rounded-lg border border-amber/25 bg-amber/10 text-amber">
              <FilePlus2 className="h-4 w-4" />
            </span>
            <h2 className="mt-3 text-[14px] font-semibold tracking-[-0.01em] text-zinc-100">
              Start with a real source
            </h2>
            <p className="mx-auto mt-1.5 max-w-[320px] text-[11px] leading-5 text-zinc-500">
              Add a paper, dataset, code repo, question or note. You supply the metadata; the
              workspace persists to your Neon account.
            </p>
            {onAddSource ? (
              <Button
                size="sm"
                variant="primary"
                icon={Plus}
                onClick={onAddSource}
                className="mt-4"
              >
                Add first source
              </Button>
            ) : null}
            <p className="mt-3 font-mono text-[8px] uppercase tracking-[0.13em] text-zinc-700">
              or press the + in the canvas toolbar
            </p>
          </motion.div>
        </div>
      ) : null}

      {/* top-left toolbar */}
      <div className="absolute left-3 top-3 z-30 flex items-center gap-0.5 rounded-lg border border-line bg-[#0E0E11]/90 p-1 shadow-panel backdrop-blur-md">
        <IconButton icon={ZoomOut} label="Zoom out" onClick={() => rf?.zoomOut({ duration: 200 })} />
        <span className="w-9 text-center font-mono text-[9px] tabular-nums text-zinc-500">
          {Math.round(zoom * 100)}%
        </span>
        <IconButton icon={ZoomIn} label="Zoom in" onClick={() => rf?.zoomIn({ duration: 200 })} />
        <span className="mx-0.5 h-4 w-px bg-line" />
        <IconButton icon={Maximize2} label="Fit graph" onClick={fitAll} />
        <IconButton
          icon={History}
          label="Toggle memory layer"
          active={state.memoryLayer}
          onClick={() => dispatch({ type: 'SET_MEMORY_LAYER', on: !state.memoryLayer })}
        />
        <span className="mx-0.5 h-4 w-px bg-line" />
        {onAddSource ? (
          <IconButton
            icon={FilePlus2}
            label="Add a real source"
            onClick={onAddSource}
          />
        ) : null}
        <IconButton icon={Plus} label="Add a note" onClick={addNote} />
      </div>

      {/* suggestions tray */}
      {pendingSuggestions.length > 0 ? (
        <div className="absolute left-3 top-[52px] z-30 w-[302px]">
          <button
            type="button"
            onClick={() => setTrayOpen((v) => !v)}
            className={cx(
              'flex w-full items-center gap-2 rounded-lg border bg-[#0E0E11]/92 px-2.5 py-2 text-left shadow-panel backdrop-blur-md transition-colors',
              trayOpen ? 'border-amber/40' : 'border-line hover:border-zinc-600',
            )}
          >
            <span className="grid h-5 w-5 place-items-center rounded bg-amber/10 text-amber">
              <Wand2 className="h-3 w-3" />
            </span>
            <span className="text-[11px] font-medium text-zinc-200">Suggested links</span>
            <span className="rounded bg-amber/15 px-1.5 py-[1px] font-mono text-[9px] text-amber">
              {pendingSuggestions.length}
            </span>
            <ChevronDown
              className={cx(
                'ml-auto h-3.5 w-3.5 text-zinc-500 transition-transform',
                trayOpen && 'rotate-180',
              )}
            />
          </button>

          <AnimatePresence>
            {trayOpen ? (
              <motion.div
                initial={{ opacity: 0, y: -4, height: 0 }}
                animate={{ opacity: 1, y: 0, height: 'auto' }}
                exit={{ opacity: 0, y: -4, height: 0 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                className="mt-1 overflow-hidden rounded-lg border border-line bg-[#0E0E11]/95 shadow-panel backdrop-blur-md"
              >
                <div className="thin-scroll max-h-[320px] divide-y divide-line-soft overflow-y-auto">
                  {pendingSuggestions.map((s) => {
                    const source = state.nodes.find((n) => n.id === s.source)
                    const target = state.nodes.find((n) => n.id === s.target)
                    return (
                      <div key={s.id} className="p-2.5">
                        <div className="flex items-center gap-1.5">
                          <span className="rounded border border-amber/20 bg-amber/[0.06] px-1 py-[1px] font-mono text-[7px] uppercase tracking-wider text-amber/80">
                            {s.kind}
                          </span>
                          <span className="truncate font-mono text-[8.5px] text-zinc-500">
                            {source?.data.title.slice(0, 24)} → {target?.data.title.slice(0, 24)}
                          </span>
                        </div>
                        <p className="mt-1.5 text-[10px] font-medium text-zinc-300">{s.label}</p>
                        <p className="mt-1 line-clamp-2 text-[9.5px] leading-4 text-zinc-500">
                          {s.rationale}
                        </p>
                        <div className="mt-2 flex items-center gap-1">
                          <Button
                            size="xs"
                            variant="primary"
                            icon={Check}
                            onClick={() => dispatch({ type: 'ACCEPT_SUGGESTION', id: s.id })}
                          >
                            Accept
                          </Button>
                          <IconButton
                            icon={Pencil}
                            label="Edit label"
                            onClick={() => {
                              setEditing(s.id)
                              setEditLabel(s.label)
                            }}
                          />
                          <IconButton
                            icon={Crosshair}
                            label="Override target"
                            onClick={() => dispatch({ type: 'OPEN_OVERRIDE_MODAL', id: s.id })}
                          />
                          <IconButton
                            icon={X}
                            label="Reject suggestion"
                            onClick={() => dispatch({ type: 'REJECT_SUGGESTION', id: s.id })}
                          />
                        </div>
                        {editing === s.id ? (
                          <div className="mt-1.5 flex items-center gap-1">
                            <input
                              autoFocus
                              value={editLabel}
                              onChange={(e) => setEditLabel(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  dispatch({ type: 'EDIT_SUGGESTION', id: s.id, label: editLabel })
                                  setEditing(null)
                                }
                                if (e.key === 'Escape') setEditing(null)
                              }}
                              className="h-6 min-w-0 flex-1 rounded border border-amber/40 bg-black/40 px-1.5 text-[9.5px] text-zinc-200 outline-none"
                            />
                            <Button
                              size="xs"
                              variant="subtle"
                              onClick={() => {
                                dispatch({ type: 'EDIT_SUGGESTION', id: s.id, label: editLabel })
                                setEditing(null)
                              }}
                            >
                              Save
                            </Button>
                          </div>
                        ) : null}
                      </div>
                    )
                  })}
                </div>
                <div className="border-t border-line-soft px-2.5 py-1.5 font-mono text-[8px] text-zinc-600">
                  Accept, edit or override every agent link.
                </div>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
      ) : null}

      {/* selected node quick actions */}
      <AnimatePresence>
        {selectedNode && selectedNode.data.kind !== 'topic' && !selectedNode.data.kind.includes('cluster') ? (
          <motion.div
            key={selectedNode.id}
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.99 }}
            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
            className="absolute right-3 top-3 z-30 w-[252px] overflow-hidden rounded-lg border border-line bg-[#0E0E11]/94 shadow-panel backdrop-blur-md"
          >
            <div className="flex items-center gap-1.5 border-b border-line-soft px-2.5 py-1.5">
              {(() => {
                const Icon = KIND_META[selectedNode.data.kind].icon
                const a = ACCENTS[selectedNode.data.accent]
                return (
                  <>
                    <span className={cx('grid h-4 w-4 place-items-center rounded', a.bg, a.text)}>
                      <Icon className="h-2.5 w-2.5" />
                    </span>
                    <span className="font-mono text-[8px] uppercase tracking-[0.14em] text-zinc-500">
                      {KIND_META[selectedNode.data.kind].label}
                    </span>
                    {selectedNode.data.status ? (
                      <StatusPill status={selectedNode.data.status} className="ml-auto" />
                    ) : null}
                    <button
                      type="button"
                      aria-label="Clear selection"
                      onClick={() => dispatch({ type: 'SELECT_NODE', id: null })}
                      className="ml-1 text-zinc-600 transition-colors hover:text-zinc-200"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </>
                )
              })()}
            </div>
            <div className="p-2.5">
              <p className="line-clamp-2 text-[11px] font-medium leading-4 text-zinc-200">
                {selectedNode.data.title}
              </p>
              <p className="mt-1 font-mono text-[8px] text-zinc-600">
                {linkCount} linked {linkCount === 1 ? 'edge' : 'edges'} · {selectedNode.data.agent ?? 'Researcher'}
              </p>
              <div className="mt-2 grid grid-cols-2 gap-1.5">
                {quickActions.map((action, i) => {
                  const Icon = action.icon
                  if (action.external) {
                    return (
                      <a
                        key={action.label}
                        href={action.external}
                        target="_blank"
                        rel="noreferrer"
                        className={cx(
                          'inline-flex h-7 items-center justify-center gap-1.5 rounded-md border border-line bg-white/[0.02] px-2 text-[10px] text-zinc-300 transition-colors hover:bg-white/[0.06]',
                          i === 0 && action.primary && 'col-span-2',
                        )}
                      >
                        <Icon className="h-3 w-3" />
                        {action.label}
                      </a>
                    )
                  }
                  return (
                    <button
                      key={action.label}
                      type="button"
                      onClick={action.onClick}
                      className={cx(
                        'inline-flex h-7 items-center justify-center gap-1.5 rounded-md px-2 text-[10px] transition-colors',
                        action.primary
                          ? 'col-span-2 bg-amber font-semibold text-black hover:bg-[#ffcc4d]'
                          : 'border border-line bg-white/[0.02] text-zinc-300 hover:bg-white/[0.06]',
                      )}
                    >
                      <Icon className="h-3 w-3" />
                      {action.label}
                    </button>
                  )
                })}
              </div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* suggestion / edge action bar */}
      <AnimatePresence>
        {selectedSuggestion ? (
          <motion.div
            key={selectedSuggestion.id}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="absolute left-1/2 top-3 z-30 w-[min(560px,calc(100%-380px))] -translate-x-1/2 rounded-lg border border-amber/30 bg-[#0E0E11]/96 p-2.5 shadow-panel backdrop-blur-md"
          >
            <div className="flex items-center gap-2">
              <span className="grid h-5 w-5 place-items-center rounded bg-amber/10 text-amber">
                <Sparkles className="h-3 w-3" />
              </span>
              <span className="font-mono text-[8px] uppercase tracking-[0.14em] text-amber/80">
                Suggested link · {selectedSuggestion.kind}
              </span>
              <span className="ml-auto truncate font-mono text-[8px] text-zinc-600">
                by {selectedSuggestion.createdBy}
              </span>
              <button
                type="button"
                aria-label="Close suggestion"
                onClick={() => dispatch({ type: 'SELECT_SUGGESTION', id: null })}
                className="text-zinc-600 hover:text-zinc-200"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
            <div className="mt-1.5 flex items-center gap-1.5 text-[10.5px] text-zinc-300">
              <span className="max-w-[42%] truncate">
                {state.nodes.find((n) => n.id === selectedSuggestion.source)?.data.title}
              </span>
              <span className="text-amber">→</span>
              <span className="max-w-[42%] truncate font-medium text-zinc-100">
                {state.nodes.find((n) => n.id === selectedSuggestion.target)?.data.title}
              </span>
              <span className="ml-auto shrink-0 font-mono text-[9px] text-zinc-500">
                {selectedSuggestion.label}
              </span>
            </div>
            <p className="mt-1 line-clamp-2 text-[9.5px] leading-4 text-zinc-500">
              {selectedSuggestion.rationale}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <Button
                size="xs"
                variant="primary"
                icon={Check}
                onClick={() => dispatch({ type: 'ACCEPT_SUGGESTION', id: selectedSuggestion.id })}
              >
                Accept
              </Button>
              <Button
                size="xs"
                variant="outline"
                icon={Pencil}
                onClick={() => {
                  setEditing(selectedSuggestion.id)
                  setEditLabel(selectedSuggestion.label)
                }}
              >
                Edit
              </Button>
              <Button
                size="xs"
                variant="outline"
                icon={Crosshair}
                onClick={() => dispatch({ type: 'OPEN_OVERRIDE_MODAL', id: selectedSuggestion.id })}
              >
                Override
              </Button>
              <Button
                size="xs"
                variant="ghost"
                icon={X}
                onClick={() => dispatch({ type: 'REJECT_SUGGESTION', id: selectedSuggestion.id })}
              >
                Reject
              </Button>
            </div>
            {editingSuggestion ? (
              <div className="mt-1.5 flex items-center gap-1.5">
                <input
                  autoFocus
                  value={editLabel}
                  onChange={(e) => setEditLabel(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      dispatch({ type: 'EDIT_SUGGESTION', id: editingSuggestion.id, label: editLabel })
                      setEditing(null)
                    }
                    if (e.key === 'Escape') setEditing(null)
                  }}
                  className="h-7 min-w-0 flex-1 rounded border border-amber/40 bg-black/40 px-2 text-[10px] text-zinc-200 outline-none"
                />
                <Button
                  size="xs"
                  variant="primary"
                  onClick={() => {
                    dispatch({ type: 'EDIT_SUGGESTION', id: editingSuggestion.id, label: editLabel })
                    setEditing(null)
                  }}
                >
                  Save label
                </Button>
              </div>
            ) : null}
          </motion.div>
        ) : selectedEdge ? (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="absolute left-1/2 top-3 z-30 flex -translate-x-1/2 items-center gap-2 rounded-lg border border-line bg-[#0E0E11]/96 px-3 py-2 shadow-panel backdrop-blur-md"
          >
            <span className="font-mono text-[8px] uppercase tracking-wider text-zinc-500">
              {selectedEdge.data?.kind ?? 'link'}
            </span>
            <span className="text-[10.5px] text-zinc-300">
              {state.nodes.find((n) => n.id === selectedEdge.source)?.data.title.slice(0, 28)} →{' '}
              {state.nodes.find((n) => n.id === selectedEdge.target)?.data.title.slice(0, 28)}
            </span>
            {selectedEdge.data?.kind !== 'memory' ? (
              <Button
                size="xs"
                variant="danger"
                icon={Trash2}
                onClick={() => dispatch({ type: 'REMOVE_EDGE', id: selectedEdge.id })}
              >
                Remove
              </Button>
            ) : null}
            <button
              type="button"
              aria-label="Clear edge"
              onClick={() => dispatch({ type: 'SELECT_EDGE', id: null })}
              className="text-zinc-600 hover:text-zinc-200"
            >
              <X className="h-3 w-3" />
            </button>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* focus chip + legend */}
      {state.view === 'focus' && state.focusTopic ? (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="absolute bottom-[52px] left-3 z-20 flex items-center gap-2 rounded-lg border border-line bg-[#0E0E11]/90 px-2.5 py-1.5 shadow-panel backdrop-blur-md"
        >
          <Crosshair className="h-3 w-3 text-amber" />
          <span className="text-[10px] text-zinc-300">
            Focused · {state.nodes.find((n) => n.id === state.focusTopic)?.data.title}
          </span>
          <button
            type="button"
            onClick={() => dispatch({ type: 'SET_VIEW', view: 'graph' })}
            className="ml-1 font-mono text-[8px] uppercase tracking-wider text-zinc-500 hover:text-zinc-200"
          >
            exit
          </button>
        </motion.div>
      ) : null}

      <div className="pointer-events-none absolute bottom-3 left-3 z-10 hidden items-center gap-3 rounded-md border border-line-soft bg-[#0C0C0F]/70 px-2 py-1.5 backdrop-blur-sm sm:flex">
        {(
          [
            ['Paper', 'amber'],
            ['Dataset', 'cyan'],
            ['Code', 'violet'],
            ['Run', 'blue'],
            ['Memory', 'zinc'],
          ] as const
        ).map(([label, accent]) => (
          <span key={label} className="flex items-center gap-1 font-mono text-[7.5px] text-zinc-500">
            <span className={cx('h-1 w-1 rounded-full', ACCENTS[accent].dot)} />
            {label}
          </span>
        ))}
        <span className="text-zinc-700">·</span>
        <span className="font-mono text-[7.5px] text-zinc-600">drag to connect</span>
      </div>

      {/* journey HUD */}
      <AnimatePresence>
        {state.journey.status !== 'idle' && !hudClosed ? (
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.99 }}
            transition={{ type: 'spring', stiffness: 360, damping: 32 }}
            className="absolute bottom-3 left-1/2 z-30 w-[min(486px,calc(100%-150px))] -translate-x-1/2 overflow-hidden rounded-lg border border-line bg-[#0F0F12]/95 shadow-panel backdrop-blur-md"
          >
            <div className="flex items-center gap-2 border-b border-line-soft px-3 py-2">
              <span className="relative flex h-1.5 w-1.5">
                <span
                  className={cx(
                    'absolute inline-flex h-full w-full rounded-full',
                    state.journey.status === 'running'
                      ? 'animate-ping bg-amber opacity-60'
                      : state.journey.status === 'done'
                        ? 'bg-emerald'
                        : 'bg-rose',
                  )}
                />
                <span
                  className={cx(
                    'relative inline-flex h-1.5 w-1.5 rounded-full',
                    state.journey.status === 'running'
                      ? 'bg-amber'
                      : state.journey.status === 'done'
                        ? 'bg-emerald'
                        : 'bg-rose',
                  )}
                />
              </span>
              <span className="font-mono text-[8px] uppercase tracking-[0.16em] text-zinc-400">
                Demo journey
              </span>
              <span className="font-mono text-[8px] text-zinc-600">
                {Math.min(state.journey.step, 6)}/6
              </span>
              {state.agents.some((a) => a.pending) && state.journey.status === 'running' ? (
                <span className="rounded border border-amber/30 bg-amber/10 px-1.5 py-[1px] font-mono text-[7px] uppercase tracking-wider text-amber">
                  human gate
                </span>
              ) : null}
              <div className="ml-auto flex items-center gap-1">
                {state.journey.status === 'running' ? (
                  <button
                    type="button"
                    onClick={onStopJourney}
                    className="flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[8px] uppercase tracking-wider text-zinc-500 transition-colors hover:bg-white/5 hover:text-rose"
                  >
                    <StopCircle className="h-3 w-3" />
                    stop
                  </button>
                ) : (
                  <button
                    type="button"
                    aria-label="Dismiss journey panel"
                    onClick={() => setHudClosed(true)}
                    className="text-zinc-600 hover:text-zinc-200"
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>
            </div>
            <div className="px-3 py-2.5">
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5, 6].map((s) => (
                  <span
                    key={s}
                    className={cx(
                      'h-1 flex-1 rounded-full transition-colors duration-500',
                      s < state.journey.step
                        ? 'bg-amber/70'
                        : s === state.journey.step
                          ? state.journey.status === 'done'
                            ? 'bg-emerald'
                            : 'bg-amber'
                          : 'bg-white/10',
                    )}
                  />
                ))}
              </div>
              <div className="mt-2 flex items-center justify-between gap-3">
                <p className="truncate text-[11px] text-zinc-300">
                  {state.journey.status === 'done'
                    ? 'Loop complete — question, reproduction and branch are linked.'
                    : state.journey.status === 'stopped'
                      ? state.journey.caption || 'Journey stopped.'
                      : state.journey.caption || 'Starting…'}
                </p>
              </div>
              {state.journey.status === 'done' ? (
                <div className="mt-2 flex items-center gap-1.5">
                  <Button
                    size="xs"
                    variant="primary"
                    icon={ArrowUpRight}
                    onClick={() => dispatch({ type: 'SET_MODAL', modal: 'export' })}
                  >
                    Export workspace
                  </Button>
                  <Button size="xs" variant="outline" icon={RotateCcw} onClick={onStartJourney}>
                    Replay
                  </Button>
                </div>
              ) : state.journey.status === 'stopped' ? (
                <div className="mt-2 flex items-center gap-1.5">
                  <Button size="xs" variant="outline" icon={RotateCcw} onClick={onStartJourney}>
                    Restart journey
                  </Button>
                </div>
              ) : null}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  )
}
