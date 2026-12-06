import type { RGNode, WorkspaceState } from '../types'
import { MEMORY_META } from '../components/ui/primitives'

/* ------------------------------------------------------------------ *
 * Export helpers — the workspace is browser-local, so everything
 * is serialised from the reducer state at the moment of export.
 * ------------------------------------------------------------------ */

function nodeLabel(state: WorkspaceState, id: string): string {
  return state.nodes.find((n) => n.id === id)?.data.title ?? id
}

function topicLabel(state: WorkspaceState, id: string | undefined): string {
  if (!id) return '—'
  return state.nodes.find((n) => n.id === id)?.data.title ?? id
}

function relevantNodes(state: WorkspaceState): RGNode[] {
  return state.nodes.filter(
    (n) => n.data.kind !== 'cluster' && n.data.kind !== 'topic',
  )
}

function stamp(date = new Date()): string {
  return date.toISOString().replace(/[:.]/g, '-').slice(0, 19)
}

function metricRows(state: WorkspaceState, nodes: RGNode[]): string {
  const withMetrics = nodes.filter((n) => n.data.experiment?.metrics.length)
  if (!withMetrics.length) {
    return '_No metrics saved yet. Run an experiment to populate this section._\n'
  }
  return withMetrics
    .map((n) => {
      const spec = n.data.experiment!
      const rows = spec.metrics
        .map((m) => `| ${m.label} | ${m.value} | ${m.delta ?? '—'} |`)
        .join('\n')
      return [
        `### ${n.data.title}`,
        '',
        `- Scope: ${spec.scope}`,
        `- Status: ${spec.status}${spec.whatIf ? ` · what-if: ${spec.whatIf}` : ''}`,
        spec.baselineId ? `- Baseline: ${nodeLabel(state, spec.baselineId)}` : '',
        '',
        '| Metric | Value | Delta |',
        '| --- | --- | --- |',
        rows,
        '',
        '> Simulated metrics for this demo workspace — not values reported in the source paper.',
        '',
      ]
        .filter(Boolean)
        .join('\n')
    })
    .join('\n')
}

export function buildMarkdown(state: WorkspaceState): string {
  const nodes = relevantNodes(state)
  const papers = nodes.filter((n) => n.data.kind === 'paper')
  const datasets = nodes.filter((n) => n.data.kind === 'dataset')
  const code = nodes.filter((n) => n.data.kind === 'code')
  const notes = nodes.filter((n) => n.data.kind === 'note')
  const experiments = nodes.filter((n) => n.data.kind === 'experiment')
  const questions = nodes.filter((n) => n.data.kind === 'question')
  const topics = state.nodes.filter((n) => n.data.kind === 'topic')

  const sourceLines = [...papers, ...datasets, ...code]
    .map((n) => {
      const meta = [n.data.authors, n.data.year, n.data.venue]
        .filter(Boolean)
        .join(' · ')
      const href = n.data.sourceHref ? ` — ${n.data.sourceHref}` : ''
      return `- **${n.data.title}** (${n.data.kind})${meta ? ` · ${meta}` : ''}${
        n.data.source ? ` · \`${n.data.source}\`` : ''
      }${href}`
    })
    .join('\n')

  const questionLines = questions
    .map(
      (n) =>
        `- ${n.data.question ?? n.data.title}\n  - Scope: ${n.data.scope ?? 'unscoped'} · status: ${
          n.data.status ?? 'open'
        }`,
    )
    .join('\n')

  const topicLines = topics
    .map((t) => {
      const count = nodes.filter((n) => n.data.topicId === t.id).length
      return `- ${t.data.title} — ${count} linked node${count === 1 ? '' : 's'}`
    })
    .join('\n')

  const suggestionLines = state.suggestions
    .map(
      (s) =>
        `- [${s.status}] ${nodeLabel(state, s.source)} → ${nodeLabel(state, s.target)} · ${
          s.label
        } _(by ${s.createdBy})_\n  - Rationale: ${s.rationale}`,
    )
    .join('\n')

  const memoryLines = state.memories
    .map(
      (m) =>
        `- **${m.time} · ${MEMORY_META[m.kind]?.label ?? m.kind}** — ${m.title}\n  - ${m.detail}${
          m.agent ? ` _(by ${m.agent})_` : ''
        }`,
    )
    .join('\n')

  const agentLines = state.agents
    .map(
      (a) =>
        `- **${a.name}** · ${a.role} · ${a.status} · value ${a.score.toFixed(1)}/10 · ${
          a.tasks
        } tasks\n  - ${a.action}`,
    )
    .join('\n')

  const logLines = state.logs
    .slice(-18)
    .map((l) => `- \`${l.time}\` [${l.level}]${l.agent ? ` ${l.agent}:` : ''} ${l.text}`)
    .join('\n')

  const edgeLines = state.edges
    .filter((e) => !e.hidden)
    .map(
      (e) =>
        `- ${nodeLabel(state, e.source)} → ${nodeLabel(state, e.target)}${
          e.label ? ` · ${e.label}` : ''
        } (${e.data?.kind ?? 'link'})`,
    )
    .join('\n')

  return `# ResearchGraph · lora-rank-8

_Exported ${new Date().toLocaleString()} · ${state.journey.status === 'done' ? '6-step demo journey complete' : `journey ${state.journey.status}`}_

> **Simulation notice** — agents and metrics in this workspace are simulated. No model was
> trained, no backend was contacted, and metric values are illustrative. Paper metadata is
> real open-access metadata; claimed paper results are never invented.

## Snapshot

| Papers | Datasets | Code | Runs | Notes | Questions | Memories | Links |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| ${papers.length} | ${datasets.length} | ${code.length} | ${experiments.length} | ${notes.length} | ${questions.length} | ${state.memories.length} | ${state.edges.filter((e) => !e.hidden).length} |

${state.savedAt ? `Last checkpoint: **${state.savedAt}** · ` : ''}Controller: ${
    state.controller.summary
  }

## Sources

${sourceLines || '_No sources yet._'}

## Research questions

${questionLines || '_No questions pinned yet._'}

## Topic map

${topicLines || '_No topics yet._'}

${topics
  .map((t) => {
    const children = nodes.filter((n) => n.data.topicId === t.id)
    if (!children.length) return ''
    return `### ${t.data.title}\n\n${children
      .map((n) => `- ${n.data.kind} · **${n.data.title}**${n.data.meta ? ` — ${n.data.meta}` : ''}`)
      .join('\n')}`
  })
  .filter(Boolean)
  .join('\n\n')}

## Experiments & metrics

${metricRows(state, experiments)}

${experiments
  .map((n) => {
    const spec = n.data.experiment
    if (!spec) return ''
    return `### ${n.data.title} · environment\n\n${spec.env
      .map((s) => `- [${s.state}] ${s.label}${s.detail ? ` — ${s.detail}` : ''}${s.time ? ` · ${s.time}` : ''}`)
      .join('\n')}${spec.fix ? `\n\n**Fix:** ${spec.fix.title} — ${spec.fix.detail} (${spec.fix.approved ? 'approved' : 'proposed'})` : ''}`
  })
  .filter(Boolean)
  .join('\n\n')}

## Suggested links

${suggestionLines || '_No suggestions were generated._'}

## Research memory

${memoryLines || '_No memories saved yet._'}

## Agent team

${agentLines || '_No active agents._'}

${state.retired.length ? `### Retired\n\n${state.retired.map((a) => `- ${a.name} · value ${a.score.toFixed(1)}/10`).join('\n')}` : ''}

## Graph links

${edgeLines || '_No links yet._'}

## Recent activity

${logLines || '_No activity yet._'}

---

_Built with ResearchGraph · browser-local · simulated agents · no auth, no backend._
`
}

export function buildJson(state: WorkspaceState): string {
  const payload = {
    app: 'ResearchGraph',
    workspace: 'lora-rank-8',
    exportedAt: new Date().toISOString(),
    simulated: true,
    notice:
      'Agents and metrics are simulated. Paper metadata is real; reported paper results are not invented.',
    journey: state.journey,
    controller: state.controller,
    savedAt: state.savedAt,
    view: state.view,
    nodes: state.nodes
      .filter((n) => n.data.kind !== 'cluster' && n.data.kind !== 'topic')
      .map((n) => ({
        id: n.id,
        type: n.data.kind,
        title: n.data.title,
        subtitle: n.data.subtitle,
        topic: n.data.topicId,
        agent: n.data.agent,
        status: n.data.status,
        accent: n.data.accent,
        source: n.data.source,
        sourceHref: n.data.sourceHref,
        authors: n.data.authors,
        year: n.data.year,
        venue: n.data.venue,
        meta: n.data.meta,
        tags: n.data.tags,
        abstract: n.data.abstract,
        question: n.data.question,
        scope: n.data.scope,
        note: n.data.note,
        sim: n.data.sim,
        experiment: n.data.experiment
          ? {
              sim: n.data.experiment.sim,
              scope: n.data.experiment.scope,
              status: n.data.experiment.status,
              whatIf: n.data.experiment.whatIf,
              baselineId: n.data.experiment.baselineId,
              seed: n.data.experiment.seed,
              startedAt: n.data.experiment.startedAt,
              finishedAt: n.data.experiment.finishedAt,
              env: n.data.experiment.env,
              fix: n.data.experiment.fix,
              metrics: n.data.experiment.metrics,
              logs: n.data.experiment.logs,
            }
          : undefined,
      })),
    edges: state.edges
      .filter((e) => !e.hidden)
      .map((e) => ({
        id: e.id,
        source: e.source,
        target: e.target,
        label: e.label,
        kind: e.data?.kind,
        suggestionId: e.data?.suggestionId,
      })),
    suggestions: state.suggestions,
    memories: state.memories,
    agents: state.agents.map((a) => ({
      id: a.id,
      name: a.name,
      role: a.role,
      status: a.status,
      action: a.action,
      score: a.score,
      tasks: a.tasks,
      reasoning: a.reasoning,
      instructions: a.instructions,
      pending: a.pending,
    })),
    retiredAgents: state.retired.map((a) => ({
      id: a.id,
      name: a.name,
      role: a.role,
      score: a.score,
    })),
    topics: state.nodes
      .filter((n) => n.data.kind === 'topic')
      .map((n) => ({
        id: n.id,
        title: n.data.title,
        count: state.nodes.filter((m) => m.data.topicId === n.id).length,
      })),
    logs: state.logs,
  }
  return JSON.stringify(payload, null, 2)
}

export function exportFilename(extension: 'md' | 'json', date = new Date()): string {
  return `researchgraph-${stamp(date)}.${extension}`
}

export function downloadFile(filename: string, content: string, mime: string): void {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.rel = 'noreferrer'
  document.body.appendChild(a)
  a.click()
  a.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1500)
}

export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    // fall through to the legacy path
  }
  try {
    const area = document.createElement('textarea')
    area.value = text
    area.setAttribute('readonly', '')
    area.style.position = 'fixed'
    area.style.opacity = '0'
    document.body.appendChild(area)
    area.select()
    const ok = document.execCommand('copy')
    area.remove()
    return ok
  } catch {
    return false
  }
}

export { topicLabel }
