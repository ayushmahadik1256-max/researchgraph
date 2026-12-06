import type {
  Agent,
  EnvStep,
  ExperimentSpec,
  LogLine,
  MemoryEvent,
  Metric,
  RGEdge,
  RGNode,
  Suggestion,
  WorkspaceState,
} from '../types'

/* ------------------------------------------------------------------ *
 * Layout — a hand-composed 1260 × 1040 world.
 * ------------------------------------------------------------------ */

export const WORLD = { width: 1260, height: 1040 }
export const CARD_W = 228
export const EXP_W = 236
export const LAB_SLOTS = [24, 270, 516, 762, 1008]
export const MEMORY_SLOTS = Array.from({ length: 7 }, (_, i) => 24 + i * 176)

export const TOPICS = [
  { id: 'topic-attn', title: 'Attention & sequence models', accent: 'amber' as const, x: 0, y: 0, w: 560, h: 260 },
  { id: 'topic-peft', title: 'Parameter-efficient tuning', accent: 'emerald' as const, x: 600, y: 0, w: 560, h: 260 },
  { id: 'topic-eval', title: 'Evaluation & data', accent: 'cyan' as const, x: 0, y: 290, w: 560, h: 260 },
  { id: 'topic-repro', title: 'Reproduction & debugging', accent: 'violet' as const, x: 600, y: 290, w: 560, h: 260 },
  { id: 'topic-lab', title: 'Experiment lab & findings', accent: 'blue' as const, x: 0, y: 580, w: 1260, h: 300 },
  { id: 'topic-memory', title: 'Research memory · auto-saved', accent: 'zinc' as const, x: 0, y: 910, w: 1260, h: 130 },
]

export const LAB_TOPIC = 'topic-lab'

/* ------------------------------------------------------------------ *
 * Small builders
 * ------------------------------------------------------------------ */

export function nowTime(d = new Date()): string {
  return d.toTimeString().slice(0, 8)
}

export function simExperiments(): Record<string, ExperimentSpec> {
  const a0: ExperimentSpec = {
    sim: true,
    scope: 'Scoped reproduction · 4-layer Transformer · 2k docs',
    status: 'success',
    seed: 42,
    startedAt: '09:21:04',
    finishedAt: '09:39:12',
    env: [
      { label: 'Create venv', detail: 'python 3.11.9', state: 'done', time: '0.8s' },
      { label: 'Install framework', detail: 'torch 2.4.1 · cpu', state: 'done', time: '12.4s' },
      { label: 'Cache WikiText-103 subset', detail: '2,000 documents', state: 'done', time: '3.1s' },
      { label: 'Train 4 epochs', detail: 'seed 42 · 12.4M params', state: 'done', time: '18m 02s' },
    ],
    metrics: [
      { label: 'Validation loss', value: '2.87', pct: 72, delta: '−0.55 vs init', good: true },
      { label: 'Token accuracy', value: '61.2%', pct: 61, delta: '+4.1 pts', good: true },
      { label: 'Throughput', value: '8.4k tok/s', pct: 48, hint: 'CPU-only, 8 threads' },
      { label: 'Peak memory', value: '5.1 GB', pct: 34 },
    ],
    logs: [
      'Loaded 2,000 documents · 8.1M tokens',
      'Model: 4 layers · 4 heads · d_model 256',
      'epoch 1/4 · loss 3.42 · 18m remaining',
      'epoch 4/4 · loss 2.87 · lr 3e-4',
      'eval · token accuracy 61.2% · loss 2.87',
      'Saved checkpoint a0-final.pt · seed 42',
    ],
  }

  const f0: ExperimentSpec = {
    sim: true,
    scope: 'QLoRA r=8 · batch 16 · fp16 · 24 GB budget',
    status: 'failed',
    seed: 7,
    startedAt: '09:31:44',
    finishedAt: '09:36:02',
    env: [
      { label: 'Create venv', detail: 'python 3.11.9', state: 'done', time: '0.7s' },
      { label: 'Install peft + bitsandbytes', detail: 'peft 0.12.0', state: 'done', time: '8.9s' },
      { label: 'Load 4-bit base', detail: 'Qwen2.5-0.5B · NF4', state: 'done', time: '41.2s' },
      { label: 'Microbatch 16 × 1024', detail: 'CUDA OOM at step 120', state: 'failed', time: '4m 18s' },
    ],
    fix: {
      title: 'Microbatch 4 + grad accumulation 4',
      detail: 'Keeps the effective batch at 16. Estimated peak 11.8 GB instead of 23.4 GB.',
      approved: false,
    },
    metrics: [],
    logs: [
      'Loaded Alpaca-cleaned subset · 2,000 rows',
      'base: Qwen2.5-0.5B · 4-bit NF4 · compute fp16',
      'step 100 · loss 1.91 · 23.1 GB reserved',
      'torch.OutOfMemoryError: tried to allocate 1.4 GiB',
      'run marked failed · no metrics written',
    ],
  }

  return { 'exp-a0': a0, 'exp-f0': f0 }
}

/* ------------------------------------------------------------------ *
 * Seed nodes
 * ------------------------------------------------------------------ */

export function clusterNode(t: (typeof TOPICS)[number]): RGNode {
  return {
    id: `cluster-${t.id.replace('topic-', '')}`,
    type: 'cluster',
    position: { x: t.x, y: t.y },
    style: { width: t.w, height: t.h },
    data: { kind: 'cluster', title: t.title, accent: t.accent, topicId: t.id },
    draggable: false,
    selectable: false,
    connectable: false,
    focusable: false,
    zIndex: 0,
  }
}

export function topicNode(t: (typeof TOPICS)[number]): RGNode {
  return {
    id: t.id,
    type: 'topic',
    position: { x: t.x + 20, y: t.y + 16 },
    style: { width: 232 },
    data: { kind: 'topic', title: t.title, accent: t.accent, topicId: t.id },
    draggable: false,
    selectable: false,
    connectable: true,
    focusable: false,
    zIndex: 1,
  }
}

export function seedNodes(): RGNode[] {
  const exps = simExperiments()

  const base = (
    id: string,
    kind: RGNode['data']['kind'],
    title: string,
    x: number,
    y: number,
    data: Partial<RGNode['data']>,
  ): RGNode => ({
    id,
    type: kind,
    position: { x, y },
    style: { width: CARD_W },
    data: { kind, title, accent: 'zinc', ...data },
    zIndex: 2,
  })

  const paper = (
    id: string,
    title: string,
    x: number,
    y: number,
    data: Partial<RGNode['data']>,
  ) => base(id, 'paper', title, x, y, { accent: 'amber', ...data })

  const nodes: RGNode[] = []

  // Clusters first so they paint behind everything.
  TOPICS.forEach((t) => nodes.push(clusterNode(t)))
  TOPICS.forEach((t) => nodes.push(topicNode(t)))

  nodes.push(
    paper('paper-attention', 'Attention Is All You Need', 24, 64, {
      authors: 'Vaswani, Shazeer, Parmar, Uszkoreit, Jones, Gomez, Kaiser, Polosukhin',
      year: '2017',
      venue: 'NeurIPS',
      source: 'arXiv:1706.03762',
      sourceHref: 'https://arxiv.org/abs/1706.03762',
      meta: '8 authors · NeurIPS 2017 · 116k citations',
      tags: ['transformer', 'self-attention', 'seq2seq'],
      status: 'reproduced',
      topicId: 'topic-attn',
      agent: 'Literature Reader',
      abstract:
        'Introduces the Transformer, a sequence model built entirely on attention, removing recurrence and convolution from the encoder–decoder stack.',
    }),
    base('note-claim-attention', 'note', 'Claim · attention alone suffices', 284, 64, {
      accent: 'amber',
      meta: 'Extracted from §3 · verified against code',
      tags: ['claim', 'method'],
      status: 'saved',
      topicId: 'topic-attn',
      agent: 'Literature Reader',
      note:
        'The paper argues recurrence is not required for sequence transduction. The scoped reproduction keeps the core multi-head attention block and drops recurrence entirely.',
    }),
    paper('paper-qlora', 'QLoRA: Efficient Finetuning of Quantized LLMs', 624, 64, {
      authors: 'Dettmers, Pagnoni, Holtzman, Zettlemoyer',
      year: '2023',
      venue: 'NeurIPS',
      source: 'arXiv:2305.14314',
      sourceHref: 'https://arxiv.org/abs/2305.14314',
      meta: '4 authors · NeurIPS 2023 · 6.2k citations',
      tags: ['4-bit', 'NF4', 'PEFT'],
      status: 'reading',
      topicId: 'topic-peft',
      agent: 'Literature Reader',
      abstract:
        'Backpropagates through a frozen 4-bit quantized language model into low-rank adapters, using NF4, double quantization and paged optimizers.',
    }),
    base('ds-wikitext', 'dataset', 'WikiText-103', 24, 354, {
      accent: 'cyan',
      source: 'arXiv:1609.07843',
      sourceHref: 'https://arxiv.org/abs/1609.07843',
      meta: '28k articles · 103M tokens · CC BY-SA',
      tags: ['corpus', 'language-modeling'],
      status: 'ready',
      topicId: 'topic-eval',
      agent: 'Cluster Architect',
    }),
    base('ds-alpaca', 'dataset', 'Alpaca-cleaned', 284, 354, {
      accent: 'cyan',
      source: 'HF · yahma/alpaca-cleaned',
      sourceHref: 'https://huggingface.co/datasets/yahma/alpaca-cleaned',
      meta: '51k instruction rows · CC BY-NC 4.0',
      tags: ['instruction', '51k rows'],
      status: 'ready',
      topicId: 'topic-eval',
      agent: 'Cluster Architect',
    }),
    base('code-mslora', 'code', 'microsoft/LoRA', 624, 354, {
      accent: 'violet',
      source: 'github.com/microsoft/LoRA',
      sourceHref: 'https://github.com/microsoft/LoRA',
      meta: 'PyTorch · MIT · reference implementation',
      tags: ['pytorch', 'rank-8', 'reference'],
      status: 'ready',
      topicId: 'topic-repro',
      agent: 'Env & Repro Runner',
    }),
    base('code-peft', 'code', 'huggingface/peft', 884, 354, {
      accent: 'violet',
      source: 'github.com/huggingface/peft',
      sourceHref: 'https://github.com/huggingface/peft',
      meta: 'Python · Apache-2.0 · adapter library',
      tags: ['library', 'adapters'],
      status: 'ready',
      topicId: 'topic-repro',
      agent: 'Env & Repro Runner',
    }),
  )

  nodes.push(
    {
      id: 'exp-a0',
      type: 'experiment',
      position: { x: LAB_SLOTS[0], y: 644 },
      style: { width: EXP_W },
      data: {
        kind: 'experiment',
        title: 'A0 · Attention scoped repro',
        accent: 'blue',
        status: 'success',
        sim: true,
        topicId: LAB_TOPIC,
        agent: 'Env & Repro Runner',
        meta: 'seed 42 · 18m 02s',
        tags: ['attention', 'baseline'],
        experiment: exps['exp-a0'],
      },
      zIndex: 2,
    },
    {
      id: 'exp-f0',
      type: 'experiment',
      position: { x: LAB_SLOTS[1], y: 644 },
      style: { width: EXP_W },
      data: {
        kind: 'experiment',
        title: 'F0 · QLoRA r=8 · batch 16',
        accent: 'rose',
        status: 'failed',
        sim: true,
        topicId: LAB_TOPIC,
        agent: 'Debugger',
        meta: 'OOM at step 120 · 4m 18s',
        tags: ['qlora', 'fp16', 'failed'],
        experiment: exps['exp-f0'],
      },
      zIndex: 2,
    },
  )

  // Seeded memory nodes (failure + proposed fix) sit in the memory lane.
  const memories: MemoryEvent[] = [
    {
      id: 'mem-oom',
      kind: 'failure',
      title: 'OOM at step 120',
      detail: 'F0 tried 16 × 1024 sequences in fp16 on a 24 GB budget. The allocator peaked at 23.4 GB.',
      time: '09:36:02',
      nodeId: 'exp-f0',
      agent: 'Debugger',
    },
    {
      id: 'mem-batch-fix',
      kind: 'fix',
      title: 'Fix proposed · batch 4 + accum 4',
      detail: 'Keeps the effective batch at 16. Estimated peak 11.8 GB. Awaiting researcher approval before a re-run.',
      time: '09:37:18',
      nodeId: 'exp-f0',
      agent: 'Debugger',
    },
  ]
  memories.forEach((m, i) => nodes.push(memoryNode(m, i)))

  return nodes
}

export function memoryNode(m: MemoryEvent, index: number): RGNode {
  const accent =
    m.kind === 'failure' ? 'rose' : m.kind === 'success' ? 'emerald' : m.kind === 'fix' ? 'amber' : m.kind === 'checkpoint' ? 'violet' : 'cyan'
  return {
    id: `mnode-${m.id}`,
    type: 'memory',
    position: { x: MEMORY_SLOTS[Math.min(index, MEMORY_SLOTS.length - 1)], y: 970 },
    style: { width: 164 },
    data: {
      kind: 'memory',
      title: m.title,
      accent,
      memoryKind: m.kind,
      meta: m.time,
      topicId: 'topic-memory',
      agent: m.agent,
    },
    zIndex: 2,
  }
}

/* ------------------------------------------------------------------ *
 * Seed edges + suggestions
 * ------------------------------------------------------------------ */

export function seedEdges(): RGEdge[] {
  const link = (
    id: string,
    source: string,
    target: string,
    label?: string,
    kind: 'link' | 'answer' = 'link',
  ): RGEdge => ({
    id,
    source,
    target,
    label,
    type: 'smoothstep',
    data: { kind },
  })

  return [
    link('e-att-a0', 'paper-attention', 'exp-a0', 'reproduced'),
    link('e-wiki-a0', 'ds-wikitext', 'exp-a0', 'eval set'),
    link('e-mslora-f0', 'code-mslora', 'exp-f0', 'runner'),
    link('e-qlora-f0', 'paper-qlora', 'exp-f0', 'scoped'),
    link('e-peft-qlora', 'code-peft', 'paper-qlora', 'implements'),
    {
      id: 'e-mem-oom',
      source: 'mnode-mem-oom',
      target: 'exp-f0',
      type: 'straight',
      data: { kind: 'memory' },
    },
    {
      id: 'e-mem-fix',
      source: 'mnode-mem-batch-fix',
      target: 'exp-f0',
      type: 'straight',
      data: { kind: 'memory' },
    },
  ]
}

export function seedSuggestions(): Suggestion[] {
  return [
    {
      id: 'sug-qlora-topic',
      source: 'paper-qlora',
      target: 'topic-peft',
      label: 'topic · parameter-efficient tuning',
      rationale: 'QLoRA extends LoRA with a 4-bit frozen base. Filing it under PEFT keeps the method lineage together.',
      kind: 'source→topic',
      status: 'pending',
      createdBy: 'Cluster Architect',
    },
    {
      id: 'sug-alpaca-provenance',
      source: 'ds-alpaca',
      target: 'exp-f0',
      label: 'training data',
      rationale: 'F0 trained on the Alpaca-cleaned subset. Linking the dataset makes the failed run reproducible.',
      kind: 'link',
      status: 'pending',
      createdBy: 'Cluster Architect',
    },
  ]
}

/* ------------------------------------------------------------------ *
 * Seed agents
 * ------------------------------------------------------------------ */

export function seedAgents(): Agent[] {
  return [
    {
      id: 'lit',
      name: 'Literature Reader',
      role: 'Source extraction',
      icon: 'book',
      accent: 'amber',
      status: 'idle',
      action: 'Watching 4 sources · 0 unread',
      reasoning: [
        'Extracts methods, claims and limitations with paragraph-level citations.',
        'Flags contradictions before they are written into the graph.',
        'Skips paywalled sources instead of guessing at their content.',
      ],
      score: 8.7,
      tasks: 4,
      pending: null,
    },
    {
      id: 'cluster',
      name: 'Cluster Architect',
      role: 'Topic mapping',
      icon: 'network',
      accent: 'emerald',
      status: 'idle',
      action: '2 topics · 2 links proposed',
      reasoning: [
        'Builds topic clusters from citations plus shared method vocabulary.',
        'Never merges two topics without a link the researcher can inspect.',
        'Leaves low-confidence assignments as suggestions, not facts.',
      ],
      score: 9.1,
      tasks: 3,
      pending: null,
    },
    {
      id: 'runner',
      name: 'Env & Repro Runner',
      role: 'Reproduction',
      icon: 'terminal',
      accent: 'blue',
      status: 'waiting',
      action: 'F0 fix ready · awaiting approval',
      reasoning: [
        'Pins every dependency and records the lockfile hash.',
        'Escalates environment changes to a human before applying them.',
        'Writes relative metrics, never fabricated paper numbers.',
      ],
      score: 8.9,
      tasks: 5,
      pending: {
        id: 'act-f0-batch',
        title: 'Apply F0 memory fix',
        detail: 'Change microbatch 16 → 4 and set gradient accumulation to 4. Effective batch stays 16. Estimated peak memory 11.8 GB.',
        kind: 'fix',
        risk: 'medium',
        createdAt: '09:37:18',
        effect: { type: 'fix-env', experimentId: 'exp-f0', envIndex: 3, fixNote: 'batch 4 × grad-accum 4' },
      },
    },
    {
      id: 'debugger',
      name: 'Debugger',
      role: 'Failure analysis',
      icon: 'bug',
      accent: 'rose',
      status: 'idle',
      action: 'Watching F0 · OOM classified',
      reasoning: [
        'Maps tracebacks to environment, data or code causes before proposing a patch.',
        'Writes one fix memory per resolved failure so the lesson survives.',
        'Refuses to re-run the same failing configuration twice.',
      ],
      score: 9.3,
      tasks: 6,
      pending: null,
    },
  ]
}

/* ------------------------------------------------------------------ *
 * Seed logs + workspace
 * ------------------------------------------------------------------ */

export function seedLogs(): LogLine[] {
  const rows: Array<[string, LogLine['level'], string, string?]> = [
    ['09:36:02', 'error', 'F0 exited 1 · CUDA out of memory at optimizer step 120', 'Debugger'],
    ['09:36:09', 'agent', 'classified failure: memory pressure · not a code bug', 'Debugger'],
    ['09:37:18', 'agent', 'proposed fix: microbatch 4 × grad-accum 4 · 11.8 GB estimated', 'Debugger'],
    ['09:38:01', 'info', 'indexed 4 sources · 2,184 chunks · local embeddings', 'Literature Reader'],
    ['09:39:12', 'ok', 'A0 finished · 4 epochs · validation loss 2.87', 'Env & Repro Runner'],
    ['09:40:10', 'human', 'workspace opened · 4 sources · 2 runs in memory'],
  ]
  return rows.map(([time, level, text, agent], i) => ({
    id: `seed-log-${i}`,
    time,
    level,
    text,
    agent,
  }))
}

export function seedMemories(): MemoryEvent[] {
  return [
    {
      id: 'mem-oom',
      kind: 'failure',
      title: 'OOM at step 120',
      detail: 'F0 tried 16 × 1024 sequences in fp16 on a 24 GB budget. The allocator peaked at 23.4 GB.',
      time: '09:36:02',
      nodeId: 'exp-f0',
      agent: 'Debugger',
    },
    {
      id: 'mem-batch-fix',
      kind: 'fix',
      title: 'Fix proposed · batch 4 + accum 4',
      detail: 'Keeps the effective batch at 16. Estimated peak 11.8 GB. Awaiting researcher approval before a re-run.',
      time: '09:37:18',
      nodeId: 'exp-f0',
      agent: 'Debugger',
    },
  ]
}

export function createInitialState(): WorkspaceState {
  return {
    nodes: seedNodes(),
    edges: seedEdges(),
    suggestions: seedSuggestions(),
    agents: seedAgents(),
    retired: [],
    controller: {
      summary: 'Two runs in memory. F0 needs a human decision; A0 is reproduced.',
      autopilot: false,
      spawns: 0,
    },
    memories: seedMemories(),
    logs: seedLogs(),
    view: 'graph',
    focusTopic: null,
    search: '',
    selectedNodeId: null,
    selectedEdgeId: null,
    selectedSuggestionId: null,
    highlightId: null,
    journey: { status: 'idle', step: 0, caption: '' },
    drawer: { open: false, tab: 'experiment' },
    expId: 'exp-f0',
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
 * Journey artefacts (stable ids so replays are idempotent)
 * ------------------------------------------------------------------ */

export function loraPaperNode(): RGNode {
  return {
    id: 'paper-lora',
    type: 'paper',
    position: { x: 884, y: 64 },
    style: { width: CARD_W },
    data: {
      kind: 'paper',
      title: 'LoRA: Low-Rank Adaptation of Large Language Models',
      accent: 'amber',
      authors: 'Hu, Shen, Wallis, Allen-Zhu, Li, Wang, Wang, Chen',
      year: '2021',
      venue: 'ICLR',
      source: 'arXiv:2106.09685',
      sourceHref: 'https://arxiv.org/abs/2106.09685',
      meta: '8 authors · ICLR 2022 · 9.8k citations',
      tags: ['low-rank', 'PEFT', 'adapters'],
      status: 'reading',
      topicId: 'topic-peft',
      agent: 'Literature Reader',
      abstract:
        'Freezes the pretrained weights and injects trainable low-rank decomposition matrices into each layer, cutting trainable parameters by orders of magnitude.',
    },
    zIndex: 2,
  }
}

export function questionNode(): RGNode {
  return {
    id: 'q-lora-rank',
    type: 'question',
    position: { x: 380, y: -132 },
    style: { width: 500 },
    data: {
      kind: 'question',
      title: 'Can rank-8 LoRA match full fine-tuning on instruction following?',
      accent: 'amber',
      question: 'Can rank-8 LoRA match full fine-tuning on instruction following?',
      scope: 'Scope · Qwen2.5-0.5B-Instruct · Alpaca-cleaned 2k subset · fixed seed · CPU logs',
      status: 'reading',
      topicId: 'topic-peft',
      agent: 'Controller',
      tags: ['research question', 'rank-8'],
    },
    zIndex: 3,
  }
}

export function loraRunEnv(): EnvStep[] {
  return [
    { label: 'Resolve workspace lock', detail: 'python 3.11.9 · torch 2.4.1', state: 'done', time: '0.6s' },
    { label: 'Install peft + transformers', detail: 'peft 0.12.0 · transformers 4.44.2', state: 'active', time: '6.1s' },
    { label: 'Dependency resolve', detail: 'tokenizers 0.20 ↔ transformers 4.44', state: 'pending' },
    { label: 'Attach LoRA r=8', detail: 'q_proj, v_proj · alpha 16', state: 'pending' },
    { label: 'Train 1 epoch · 2k rows', detail: 'effective batch 16 · seed 42', state: 'pending' },
  ]
}

export function loraRunMetrics(): Metric[] {
  return [
    { label: 'Eval loss', value: '1.842', pct: 66, delta: '−0.025 vs full FT', good: true },
    { label: 'Instruction win-rate', value: '48.6%', pct: 49, delta: '≈ parity (within noise)', good: true },
    { label: 'Trainable params', value: '0.62%', pct: 7, delta: '4.2M of 676M' },
    { label: 'Train time', value: '42m 10s', pct: 54, hint: 'CPU logs · illustrative' },
  ]
}

export function branchMetrics(whatIf: string, baseline: string): Metric[] {
  let h = 0
  for (let i = 0; i < whatIf.length; i++) h = (h * 31 + whatIf.charCodeAt(i)) >>> 0
  const lossDelta = ((h % 9) + 1) / 1000
  const winDelta = -((h % 5) + 1) / 10
  const params = 0.31
  return [
    {
      label: 'Eval loss',
      value: (1.842 + lossDelta).toFixed(3),
      pct: 64,
      delta: `+${(lossDelta * 1000).toFixed(0)}e-3 vs ${baseline}`,
    },
    {
      label: 'Instruction win-rate',
      value: `${(48.6 + winDelta).toFixed(1)}%`,
      pct: 46,
      delta: `${winDelta.toFixed(1)} pts vs baseline`,
    },
    { label: 'Trainable params', value: `${params}%`, pct: 4, delta: 'half of rank 8' },
    { label: 'Train time', value: '31m 40s', pct: 41, delta: '26% faster' },
  ]
}

export function fmtWhatIf(s: string): string {
  return s.trim().replace(/\s+/g, ' ')
}
