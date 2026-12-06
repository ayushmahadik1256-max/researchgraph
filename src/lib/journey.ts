import type { Dispatch } from 'react'
import type { EnvStep, RGEdge, RGNode, WorkspaceState } from '../types'
import type { WorkspaceAction } from '../state/reducer'
import {
  LAB_SLOTS,
  loraPaperNode,
  loraRunEnv,
  loraRunMetrics,
  questionNode,
} from '../data/seed'

class Cancelled extends Error {}

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))

type Deps = {
  dispatch: Dispatch<WorkspaceAction>
  getState: () => WorkspaceState
  isAlive: () => boolean
}

function freeSlot(nodes: RGNode[]): number | null {
  const used = new Set(
    nodes.filter((n) => n.data.kind === 'experiment').map((n) => Math.round(n.position.x)),
  )
  for (const x of LAB_SLOTS) if (!used.has(x)) return x
  return null
}

function loraRunNode(slot: number): RGNode {
  return {
    id: 'exp-lora8',
    type: 'experiment',
    position: { x: slot, y: 644 },
    style: { width: 236 },
    data: {
      kind: 'experiment',
      title: 'E01 · LoRA r=8 · scoped repro',
      accent: 'blue',
      status: 'running',
      sim: true,
      topicId: 'topic-lab',
      agent: 'Env & Repro Runner',
      meta: 'resolving environment · seed 42',
      tags: ['lora', 'rank-8', 'scoped'],
      experiment: {
        sim: true,
        scope: 'Scoped reproduction · Qwen2.5-0.5B-Instruct · Alpaca 2k · rank 8',
        status: 'running',
        seed: 42,
        startedAt: 'now',
        env: loraRunEnv(),
        metrics: [],
        logs: [
          'workspace lock resolved · 41 packages',
          'installing peft 0.12.0 + transformers 4.44.2',
          'dependency resolver: tokenizers 0.20.0 selected',
        ],
      },
    },
    zIndex: 2,
  }
}

function findingNode(slot: number): RGNode {
  return {
    id: 'note-finding',
    type: 'note',
    position: { x: slot, y: 644 },
    style: { width: 228 },
    data: {
      kind: 'note',
      title: 'Finding · rank 8 is within noise',
      accent: 'emerald',
      status: 'success',
      topicId: 'topic-lab',
      agent: 'Literature Reader',
      meta: 'answer · 4 metrics · scoped',
      tags: ['answer', 'rank-8', 'pareto'],
      note:
        'Rank 8 tracks the full fine-tune within the observed noise band at 0.62% trainable params. The branch at rank 4 is cheaper again but gives back a little instruction win-rate. All figures are simulated, not values reported in the paper.',
    },
    zIndex: 2,
  }
}

const baselineSlot = (nodes: RGNode[]) => freeSlot(nodes) ?? 516

export async function playJourney({ dispatch, getState, isAlive }: Deps): Promise<void> {
  const check = () => {
    if (!isAlive()) throw new Cancelled()
  }
  const wait = async (ms: number) => {
    check()
    await sleep(ms)
    check()
  }
  const agent = (id: string) => getState().agents.find((a) => a.id === id)

  const stop = (reason: string) => {
    dispatch({ type: 'JOURNEY_STOP', reason })
  }

  try {
    /* ---------------------------------------------------------- *
     * Step 1 — add a paper and a research question
     * ---------------------------------------------------------- */
    dispatch({
      type: 'JOURNEY_STEP',
      step: 1,
      caption: 'Add a paper and a research question',
    })
    dispatch({
      type: 'AGENT_PATCH',
      id: 'lit',
      patch: {
        status: 'running',
        action: 'Resolving arXiv:2106.09685 · LoRA',
        reasoning: [
          'Metadata request resolved · Hu et al., 2021 · ICLR 2022.',
          ...(agent('lit')?.reasoning ?? []),
        ].slice(0, 3),
      },
    })
    dispatch({ type: 'LOG', level: 'agent', agent: 'Literature Reader', text: 'Fetching arXiv:2106.09685 · LoRA' })
    await wait(900)

    dispatch({ type: 'ADD_NODES', nodes: [loraPaperNode()], select: 'paper-lora' })
    dispatch({
      type: 'SAVE_MEMORY',
      memory: {
        id: 'mem-paper-add',
        kind: 'decision',
        title: 'Paper added · LoRA (2021)',
        detail: 'Hu et al., ICLR 2022. Low-rank adapters added to the parameter-efficient tuning cluster.',
        nodeId: 'paper-lora',
        agent: 'Literature Reader',
        step: 1,
      },
    })
    dispatch({
      type: 'TOAST',
      toast: { tone: 'ok', title: 'LoRA added', detail: 'arXiv:2106.09685 · Hu et al., 2021' },
    })
    dispatch({ type: 'HIGHLIGHT', id: 'paper-lora' })
    await wait(800)

    dispatch({ type: 'ADD_NODES', nodes: [questionNode()], select: 'q-lora-rank' })
    dispatch({
      type: 'AGENT_PATCH',
      id: 'lit',
      patch: {
        status: 'done',
        action: '2 sources linked · question seeded',
        tasks: (agent('lit')?.tasks ?? 0) + 1,
      },
    })
    dispatch({
      type: 'CONTROLLER_PATCH',
      patch: { summary: 'LoRA + a scoped question are in. Reading starts from a real source base.' },
    })
    dispatch({ type: 'HIGHLIGHT', id: 'q-lora-rank' })
    dispatch({ type: 'LOG', level: 'ok', agent: 'Controller', text: 'Research question pinned above the topic map' })
    await wait(1050)

    /* ---------------------------------------------------------- *
     * Step 2 — agents read and cluster sources
     * ---------------------------------------------------------- */
    dispatch({ type: 'JOURNEY_STEP', step: 2, caption: 'Agents read and cluster the sources' })
    dispatch({ type: 'HIGHLIGHT', id: null })
    dispatch({
      type: 'AGENT_PATCH',
      id: 'lit',
      patch: { status: 'running', action: 'Reading 5 sources · extracting claims' },
    })
    dispatch({ type: 'LOG', level: 'agent', agent: 'Literature Reader', text: 'Pass 1/2 · methods + claims · 2,184 chunks' })
    await wait(1250)

    dispatch({
      type: 'AGENT_PATCH',
      id: 'lit',
      patch: {
        status: 'done',
        action: 'Extracted 11 claims · 3 open questions',
        tasks: (agent('lit')?.tasks ?? 0) + 1,
      },
    })
    dispatch({ type: 'LOG', level: 'ok', agent: 'Literature Reader', text: 'Claims extracted with paragraph anchors' })

    dispatch({
      type: 'AGENT_PATCH',
      id: 'cluster',
      patch: { status: 'running', action: 'Mapping nodes onto topics · 2 proposals' },
    })
    dispatch({
      type: 'ADD_SUGGESTIONS',
      suggestions: [
        {
          id: 'sug-lora-topic',
          source: 'paper-lora',
          target: 'topic-peft',
          label: 'topic · parameter-efficient tuning',
          rationale:
            'LoRA is the direct method ancestor of QLoRA. It belongs in the same cluster with a source→topic link.',
          kind: 'source→topic',
          status: 'pending',
          createdBy: 'Cluster Architect',
        },
      ],
    })
    await wait(1000)

    dispatch({ type: 'ACCEPT_SUGGESTION', id: 'sug-lora-topic' })
    dispatch({ type: 'ACCEPT_SUGGESTION', id: 'sug-qlora-topic' })
    dispatch({
      type: 'AGENT_PATCH',
      id: 'cluster',
      patch: {
        status: 'done',
        action: '2 topic links accepted · 1 provenance link left for review',
        tasks: (agent('cluster')?.tasks ?? 0) + 1,
      },
    })
    dispatch({
      type: 'SAVE_MEMORY',
      memory: {
        id: 'mem-cluster-pass',
        kind: 'decision',
        title: 'Clustered 5 sources into 2 topics',
        detail: 'LoRA + QLoRA → parameter-efficient tuning. Alpaca provenance still needs a researcher decision.',
        nodeId: 'topic-peft',
        agent: 'Cluster Architect',
        step: 2,
      },
    })
    dispatch({
      type: 'CONTROLLER_PATCH',
      patch: { summary: 'Topic map updated. One suggested link is deliberately left for review.' },
    })
    dispatch({
      type: 'TOAST',
      toast: {
        tone: 'info',
        title: 'Cluster proposal applied',
        detail: '2 links accepted · 1 suggestion is waiting for you.',
      },
    })
    await wait(1100)

    /* ---------------------------------------------------------- *
     * Step 3 — run a scoped reproduction (with a human gate)
     * ---------------------------------------------------------- */
    dispatch({ type: 'JOURNEY_STEP', step: 3, caption: 'Agents run a scoped reproduction' })
    dispatch({ type: 'OPEN_DRAWER', tab: 'experiment' })
    const slot = baselineSlot(getState().nodes)
    dispatch({
      type: 'ADD_NODES',
      nodes: [loraRunNode(slot)],
      edges: [
        {
          id: 'e-lora-run',
          source: 'paper-lora',
          target: 'exp-lora8',
          label: 'scoped run',
          type: 'smoothstep',
          data: { kind: 'link' },
        },
      ],
      select: 'exp-lora8',
    })
    dispatch({ type: 'OPEN_EXPERIMENT', id: 'exp-lora8' })
    dispatch({
      type: 'AGENT_PATCH',
      id: 'runner',
      patch: { status: 'running', action: 'Building env · peft + transformers 4.44.2', pending: null },
    })
    dispatch({
      type: 'LOG_MANY',
      lines: [
        { level: 'info', agent: 'Env & Repro Runner', text: 'workspace lock resolved · 41 packages' },
        { level: 'info', agent: 'Env & Repro Runner', text: 'peft 0.12.0 + transformers 4.44.2 installed' },
        { level: 'warn', agent: 'Env & Repro Runner', text: 'resolver picked tokenizers 0.20.0 · incompatible with transformers 4.44' },
      ],
    })
    await wait(1500)

    const failedEnv: EnvStep[] = loraRunEnv().map((step, i) =>
      i < 2
        ? { ...step, state: 'done', time: '1.2s' }
        : i === 2
          ? { ...step, state: 'failed', detail: 'tokenizers 0.20.0 ↔ transformers 4.44', time: '0.4s' }
          : step,
    )
    dispatch({
      type: 'PATCH_NODE',
      id: 'exp-lora8',
      status: 'failed',
      data: {
        meta: 'dependency resolve failed · no metrics',
        experiment: {
          status: 'failed',
          env: failedEnv,
          fix: {
            title: 'Pin tokenizers 0.19.1',
            detail:
              'transformers 4.44 requires tokenizers < 0.20. Pin the compatible wheel, rebuild the env, keep the lock hash.',
            approved: false,
          },
          logs: [
            'workspace lock resolved · 41 packages',
            'peft 0.12.0 + transformers 4.44.2 installed',
            'resolver picked tokenizers 0.20.0',
            'dependency check failed · run halted before training',
          ],
        },
      },
    })
    dispatch({
      type: 'SAVE_MEMORY',
      memory: {
        id: 'mem-dep-fail',
        kind: 'failure',
        title: 'Dependency resolve failed',
        detail: 'tokenizers 0.20.0 conflicts with transformers 4.44.2. No training steps were run, so no metrics exist.',
        nodeId: 'exp-lora8',
        agent: 'Env & Repro Runner',
        step: 3,
      },
    })
    dispatch({
      type: 'AGENT_PATCH',
      id: 'debugger',
      patch: { status: 'running', action: 'Reading resolver trace · dependency, not code' },
    })
    dispatch({
      type: 'AGENT_REQUEST',
      id: 'runner',
      action: {
        id: 'act-pin-tokenizers',
        title: 'Pin tokenizers 0.19.1 and rebuild',
        detail:
          'Pin the compatible tokenizers wheel, rebuild the environment and resume E01. The lock hash changes; the seed and data stay fixed.',
        kind: 'fix',
        risk: 'medium',
        createdAt: 'now',
        effect: {
          type: 'fix-env',
          experimentId: 'exp-lora8',
          envIndex: 2,
          fixNote: 'tokenizers 0.19.1 · pinned',
          memoryId: 'mem-dep-fix',
          memoryTitle: 'Fix applied · tokenizers pinned',
          memoryDetail: 'tokenizers 0.19.1 restores compatibility with transformers 4.44.2. The run can resume.',
        },
      },
    })
    dispatch({
      type: 'LOG',
      level: 'warn',
      agent: 'Env & Repro Runner',
      text: 'Human approval requested · pin tokenizers 0.19.1',
    })

    // Approval window: the researcher can approve, reject or pause.
    await wait(2800)
    const runner = agent('runner')
    if (runner?.status === 'paused') {
      stop('Paused at the approval gate. Resume the runner to continue.')
      return
    }
    if (runner?.status === 'rejected') {
      stop('The fix was rejected. E01 keeps its failure memory.')
      return
    }
    if (runner?.pending) {
      dispatch({ type: 'AGENT_APPROVE', id: 'runner' })
    }
    await wait(1100)

    const fixedSpec = getState().nodes.find((n) => n.id === 'exp-lora8')?.data.experiment
    if (!fixedSpec?.fix?.approved) {
      stop('The approval gate closed without a fix. Journey paused before training.')
      return
    }

    dispatch({
      type: 'PATCH_NODE',
      id: 'exp-lora8',
      status: 'success',
      data: {
        meta: '1 epoch · 42m 10s · metrics simulated',
        experiment: {
          status: 'success',
          finishedAt: 'now',
          env: [
            { label: 'Resolve workspace lock', detail: 'python 3.11.9 · torch 2.4.1', state: 'done', time: '0.6s' },
            { label: 'Install peft + transformers', detail: 'peft 0.12.0 · transformers 4.44.2', state: 'done', time: '6.1s' },
            { label: 'Dependency resolve', detail: 'tokenizers 0.19.1 · pinned', state: 'fixed', time: '4.1s' },
            { label: 'Attach LoRA r=8', detail: 'q_proj, v_proj · alpha 16', state: 'done', time: '2.1s' },
            { label: 'Train 1 epoch · 2k rows', detail: 'effective batch 16 · seed 42', state: 'done', time: '42m 10s' },
          ],
          metrics: loraRunMetrics(),
          logs: [
            'tokenizers 0.19.1 · pinned · lock hash e3f1',
            'LoRA r=8 attached · 4.2M trainable of 676M',
            'epoch 1/1 · loss 1.90 → 1.84',
            'eval · loss 1.842 · win-rate 48.6%',
            'metrics are simulated, not values reported in the paper',
          ],
        },
      },
    })
    dispatch({
      type: 'AGENT_PATCH',
      id: 'runner',
      patch: {
        status: 'done',
        action: 'Reproduction succeeded · 4 metrics saved',
        tasks: (agent('runner')?.tasks ?? 0) + 1,
        pending: null,
      },
    })
    dispatch({
      type: 'AGENT_PATCH',
      id: 'debugger',
      patch: {
        status: 'done',
        action: 'Fix verified · dependency lesson written',
        tasks: (agent('debugger')?.tasks ?? 0) + 1,
      },
    })
    dispatch({
      type: 'TOAST',
      toast: {
        tone: 'ok',
        title: 'Reproduction succeeded',
        detail: 'E01 metrics are linked. All values are labelled simulated.',
      },
    })
    dispatch({ type: 'HIGHLIGHT', id: 'exp-lora8' })
    await wait(1300)

    /* ---------------------------------------------------------- *
     * Step 4 — results appear as linked nodes
     * ---------------------------------------------------------- */
    dispatch({ type: 'JOURNEY_STEP', step: 4, caption: 'Results appear as linked nodes' })
    const resultEdges: RGEdge[] = [
      {
        id: 'e-alpaca-run',
        source: 'ds-alpaca',
        target: 'exp-lora8',
        label: '2k subset',
        type: 'smoothstep',
        data: { kind: 'link' },
      },
      {
        id: 'e-peft-run',
        source: 'code-peft',
        target: 'exp-lora8',
        label: 'runner',
        type: 'smoothstep',
        data: { kind: 'link' },
      },
    ]
    dispatch({ type: 'ADD_EDGES', edges: resultEdges })
    dispatch({ type: 'HIGHLIGHT', id: null })
    dispatch({
      type: 'ADD_SUGGESTIONS',
      suggestions: [
        {
          id: 'sug-question-answer',
          source: 'q-lora-rank',
          target: 'exp-lora8',
          label: 'answer · within noise',
          rationale:
            'E01 measured rank-8 LoRA against the full fine-tune baseline. Link the question to its answer, not to a summary.',
          kind: 'question→answer',
          status: 'pending',
          createdBy: 'Cluster Architect',
        },
      ],
    })
    dispatch({
      type: 'AGENT_PATCH',
      id: 'cluster',
      patch: { status: 'running', action: 'Linking question → measured answer' },
    })
    await wait(950)
    dispatch({ type: 'ACCEPT_SUGGESTION', id: 'sug-question-answer' })

    const findSlot = freeSlot(getState().nodes)
    if (findSlot !== null) {
      dispatch({
        type: 'ADD_NODES',
        nodes: [findingNode(findSlot)],
        edges: [
          {
            id: 'e-run-finding',
            source: 'exp-lora8',
            target: 'note-finding',
            label: 'supports',
            type: 'smoothstep',
            data: { kind: 'link' },
          },
        ],
      })
    }
    dispatch({ type: 'HIGHLIGHT', id: 'exp-lora8' })
    dispatch({
      type: 'SAVE_MEMORY',
      memory: {
        id: 'mem-answer',
        kind: 'success',
        title: 'Question answered · rank 8 holds',
        detail:
          'Scoped evidence links the question to E01: 0.62% trainable params, eval loss within the observed noise band. Simulated metrics only.',
        nodeId: 'exp-lora8',
        agent: 'Literature Reader',
        step: 4,
      },
    })
    dispatch({
      type: 'AGENT_PATCH',
      id: 'cluster',
      patch: {
        status: 'idle',
        action: 'Question linked to a measured answer',
        tasks: (agent('cluster')?.tasks ?? 0) + 1,
      },
    })
    dispatch({
      type: 'AGENT_PATCH',
      id: 'lit',
      patch: {
        status: 'done',
        action: 'Finding written from metrics, not abstract claims',
        tasks: (agent('lit')?.tasks ?? 0) + 1,
      },
    })
    dispatch({ type: 'OPEN_EXPERIMENT', id: 'exp-lora8' })
    dispatch({ type: 'TOAST', toast: { tone: 'ok', title: 'Answer linked', detail: 'Question → E01 is now a measured edge.' } })
    await wait(1450)

    /* ---------------------------------------------------------- *
     * Step 5 — ask a what-if and re-run
     * ---------------------------------------------------------- */
    dispatch({ type: 'JOURNEY_STEP', step: 5, caption: 'Ask “what if” and branch the run' })
    dispatch({ type: 'SET_TAB', tab: 'experiment' })
    dispatch({ type: 'OPEN_EXPERIMENT', id: 'exp-lora8' })
    dispatch({ type: 'AGENT_PATCH', id: 'cluster', patch: { status: 'thinking', action: 'Designing a lower-rank branch' } })

    const prompt = 'rank 4 instead of 8, same seed'
    for (let i = 1; i <= prompt.length; i++) {
      dispatch({ type: 'SET_WHATIF', text: prompt.slice(0, i) })
      await wait(24)
    }
    await wait(420)
    dispatch({ type: 'RUN_BRANCH', baselineId: 'exp-lora8', whatIf: prompt })
    dispatch({
      type: 'LOG',
      level: 'info',
      agent: 'Env & Repro Runner',
      text: 'What-if branch queued · rank 4 · cloned env + seed',
    })
    await wait(3600)
    dispatch({
      type: 'AGENT_PATCH',
      id: 'cluster',
      patch: { status: 'done', action: 'Branch adds a cheaper, slightly weaker option', tasks: (agent('cluster')?.tasks ?? 0) + 1 },
    })
    dispatch({
      type: 'CONTROLLER_PATCH',
      patch: { summary: 'Branch complete. The trade-off is on the canvas, not buried in a log.' },
    })
    await wait(900)

    /* ---------------------------------------------------------- *
     * Step 6 — save, share or export
     * ---------------------------------------------------------- */
    dispatch({ type: 'JOURNEY_STEP', step: 6, caption: 'Save, share, or export the workspace' })
    dispatch({ type: 'AGENT_PATCH', id: 'runner', patch: { status: 'running', action: 'Writing checkpoint · graph + memories' } })
    dispatch({
      type: 'SAVE_MEMORY',
      memory: {
        id: 'mem-checkpoint-final',
        kind: 'checkpoint',
        title: 'Workspace checkpointed',
        detail: '6-step loop complete. Markdown + JSON export ready. All agent work stays local.',
        agent: 'Controller',
        step: 6,
      },
    })
    await wait(850)
    dispatch({
      type: 'AGENT_PATCH',
      id: 'runner',
      patch: {
        status: 'idle',
        action: 'Checkpoint saved · export ready',
        tasks: (agent('runner')?.tasks ?? 0) + 1,
      },
    })
    dispatch({ type: 'MARK_SAVED' })
    await wait(700)
    dispatch({ type: 'JOURNEY_DONE' })
  } catch (err) {
    if (err instanceof Cancelled) return
    throw err
  }
}
