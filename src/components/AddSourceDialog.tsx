import { useEffect, useMemo, useRef, useState, type Dispatch } from 'react'
import { Plus } from 'lucide-react'
import type { NodeKind, RGNode, RGNodeData, WorkspaceState } from '../types'
import type { WorkspaceAction } from '../state/reducer'
import { Button, KIND_META, ModalShell, cx } from './ui/primitives'

type SourceKind = Extract<NodeKind, 'paper' | 'dataset' | 'code' | 'question' | 'note'>

const SOURCE_KINDS: SourceKind[] = ['paper', 'dataset', 'code', 'question', 'note']

const ACCENT: Record<SourceKind, RGNodeData['accent']> = {
  paper: 'amber',
  dataset: 'cyan',
  code: 'violet',
  question: 'violet',
  note: 'zinc',
}

const COPY: Record<
  SourceKind,
  { title: string; titlePlaceholder: string; link: string; detail: string; detailPlaceholder: string }
> = {
  paper: {
    title: 'Paper title',
    titlePlaceholder: 'e.g. Attention Is All You Need',
    link: 'Paper URL / DOI',
    detail: 'Abstract or claim',
    detailPlaceholder: 'Paste the abstract, or the claim you want to track. Nothing is fetched automatically.',
  },
  dataset: {
    title: 'Dataset name',
    titlePlaceholder: 'e.g. WikiText-103',
    link: 'Dataset URL',
    detail: 'Description',
    detailPlaceholder: 'What is in it, what split you use, licence or access notes.',
  },
  code: {
    title: 'Repository / codebase',
    titlePlaceholder: 'e.g. microsoft/LoRA',
    link: 'Repository URL',
    detail: 'What it implements',
    detailPlaceholder: 'Which method or run this code supports, and any pinning notes.',
  },
  question: {
    title: 'Research question',
    titlePlaceholder: 'e.g. Does rank 8 preserve LoRA quality?',
    link: 'Context URL (optional)',
    detail: 'Why it matters / scope',
    detailPlaceholder: 'What would answer it? Include dataset, budget or constraint.',
  },
  note: {
    title: 'Note title',
    titlePlaceholder: 'e.g. Why F0 OOMs on the 24 GB budget',
    link: 'Related URL (optional)',
    detail: 'Note body',
    detailPlaceholder: 'Write the observation, decision or next step.',
  },
}

const FIELD =
  'w-full rounded-md border border-line bg-black/30 px-2.5 text-[11.5px] text-zinc-200 outline-none transition-colors placeholder:text-zinc-600 focus:border-amber/45'
const INPUT = `h-8 ${FIELD}`
const LABEL = 'mb-1 block font-mono text-[8.5px] uppercase tracking-[0.13em] text-zinc-600'

export default function AddSourceDialog({
  open,
  onClose,
  state,
  dispatch,
}: {
  open: boolean
  onClose: () => void
  state: WorkspaceState
  dispatch: Dispatch<WorkspaceAction>
}) {
  const [kind, setKind] = useState<SourceKind>('paper')
  const [title, setTitle] = useState('')
  const [link, setLink] = useState('')
  const [authors, setAuthors] = useState('')
  const [year, setYear] = useState('')
  const [venue, setVenue] = useState('')
  const [tags, setTags] = useState('')
  const [detail, setDetail] = useState('')
  const [error, setError] = useState('')
  const titleRef = useRef<HTMLInputElement>(null)

  const copy = COPY[kind]
  const meta = KIND_META[kind]

  useEffect(() => {
    if (!open) return
    const timer = window.setTimeout(() => titleRef.current?.focus(), 80)
    return () => window.clearTimeout(timer)
  }, [open])

  const nextPosition = useMemo(() => {
    const placed = state.nodes.filter(
      (n) => !['memory', 'topic', 'cluster'].includes(n.data.kind),
    ).length
    return {
      x: 40 + (placed % 3) * 330,
      y: 80 + Math.floor(placed / 3) * 255,
    }
  }, [state.nodes])

  const reset = () => {
    setTitle('')
    setLink('')
    setAuthors('')
    setYear('')
    setVenue('')
    setTags('')
    setDetail('')
    setError('')
  }

  const close = () => {
    onClose()
    reset()
  }

  const submit = () => {
    const cleanTitle = title.trim()
    const cleanDetail = detail.trim()
    const cleanLink = link.trim()
    const cleanTags = tags
      .split(',')
      .map((tag) => tag.trim())
      .filter(Boolean)
      .slice(0, 8)

    if (!cleanTitle) {
      setError(`Add a ${meta.label.toLowerCase()} title first.`)
      titleRef.current?.focus()
      return
    }

    const uid =
      typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID().slice(0, 8)
        : Math.random().toString(36).slice(2, 10)
    const id = `${kind}-${uid}`
    const href = /^https?:\/\//i.test(cleanLink) ? cleanLink : undefined
    const byline = [authors.trim(), year.trim(), venue.trim()].filter(Boolean).join(' · ')

    const subtitle =
      kind === 'paper'
        ? byline || 'User-entered paper metadata'
        : kind === 'question'
          ? 'Open question · scoped by you'
          : kind === 'note'
            ? 'Research note · written by you'
            : cleanLink || 'User-provided source'

    const data: RGNodeData = {
      kind,
      title: cleanTitle,
      subtitle,
      accent: ACCENT[kind],
      status: kind === 'note' ? 'saved' : 'ready',
      agent: 'Researcher',
      tags: cleanTags.length ? cleanTags : [kind],
      source:
        kind === 'paper'
          ? cleanLink || byline || 'User-entered'
          : cleanLink || 'Added by you',
      sourceHref: href,
      authors: kind === 'paper' ? authors.trim() || undefined : undefined,
      year: kind === 'paper' ? year.trim() || undefined : undefined,
      venue: kind === 'paper' ? venue.trim() || undefined : undefined,
      abstract: kind === 'paper' || kind === 'dataset' ? cleanDetail || undefined : undefined,
      note: kind === 'note' || kind === 'question' ? cleanDetail || undefined : undefined,
      question: kind === 'question' ? cleanTitle : undefined,
      scope: kind === 'question' ? cleanDetail || undefined : undefined,
      meta: 'real source · entered by you',
    }

    const node: RGNode = {
      id,
      type: kind,
      position: nextPosition,
      style: { width: 228 },
      data,
      zIndex: 2,
    }

    dispatch({ type: 'ADD_NODES', nodes: [node], select: id })
    dispatch({
      type: 'SAVE_MEMORY',
      memory: {
        id: `mem-add-${id}`,
        kind: 'decision',
        title: `Added ${meta.label.toLowerCase()} · ${cleanTitle.slice(0, 58)}`,
        detail: `Researcher entered this ${kind} directly. It is persisted in Neon and can be linked, inspected or reproduced.`,
        nodeId: id,
        agent: 'Researcher',
      },
    })
    dispatch({
      type: 'LOG',
      level: 'human',
      text: `Added ${kind} · ${cleanTitle}`,
      agent: 'Researcher',
    })
    dispatch({
      type: 'TOAST',
      toast: {
        tone: 'ok',
        title: `${meta.label} added`,
        detail: 'Saved to your workspace. Drag a handle to link it.',
      },
    })

    close()
  }

  return (
    <ModalShell open={open} onClose={close} width="max-w-xl" labelledBy="add-source-title">
      <div className="flex items-start gap-3 border-b border-line px-4 py-3.5 pr-12">
        <span className="grid h-8 w-8 place-items-center rounded-md bg-amber/10 text-amber">
          <Plus className="h-4 w-4" />
        </span>
        <div>
          <h2 id="add-source-title" className="text-[13.5px] font-semibold text-zinc-100">
            Add a real source
          </h2>
          <p className="mt-0.5 text-[10.5px] leading-4 text-zinc-500">
            You supply the metadata. ResearchGraph doesn’t fetch or invent paper claims.
          </p>
        </div>
      </div>

      <div className="px-4 py-3.5">
        <div className="flex flex-wrap gap-1">
          {SOURCE_KINDS.map((candidate) => {
            const candidateMeta = KIND_META[candidate]
            const Icon = candidateMeta.icon
            const active = candidate === kind
            return (
              <button
                key={candidate}
                type="button"
                onClick={() => {
                  setKind(candidate)
                  setError('')
                }}
                className={cx(
                  'inline-flex h-7 items-center gap-1.5 rounded-md border px-2 text-[10.5px] transition-colors',
                  active
                    ? 'border-amber/40 bg-amber/10 text-amber'
                    : 'border-line bg-white/[0.02] text-zinc-500 hover:border-zinc-600 hover:text-zinc-200',
                )}
              >
                <Icon className="h-3 w-3" />
                {candidateMeta.label}
              </button>
            )
          })}
        </div>

        <div className="mt-3.5 grid gap-2.5">
          <div>
            <label className={LABEL} htmlFor="source-title">
              {copy.title} <span className="text-amber/70">required</span>
            </label>
            <input
              id="source-title"
              ref={titleRef}
              value={title}
              onChange={(event) => {
                setTitle(event.target.value)
                if (error) setError('')
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault()
                  submit()
                }
              }}
              placeholder={copy.titlePlaceholder}
              maxLength={180}
              className={INPUT}
            />
          </div>

          <div className={kind === 'paper' ? 'grid grid-cols-2 gap-2.5' : ''}>
            <div>
              <label className={LABEL} htmlFor="source-link">
                {copy.link}
              </label>
              <input
                id="source-link"
                value={link}
                onChange={(event) => setLink(event.target.value)}
                placeholder="https://…"
                className={INPUT}
              />
            </div>
            {kind === 'paper' ? (
              <div>
                <label className={LABEL} htmlFor="source-year">
                  Year
                </label>
                <input
                  id="source-year"
                  value={year}
                  onChange={(event) => setYear(event.target.value)}
                  placeholder="2024"
                  maxLength={12}
                  className={INPUT}
                />
              </div>
            ) : null}
          </div>

          {kind === 'paper' ? (
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className={LABEL} htmlFor="source-authors">
                  Authors
                </label>
                <input
                  id="source-authors"
                  value={authors}
                  onChange={(event) => setAuthors(event.target.value)}
                  placeholder="Hu et al."
                  className={INPUT}
                />
              </div>
              <div>
                <label className={LABEL} htmlFor="source-venue">
                  Venue
                </label>
                <input
                  id="source-venue"
                  value={venue}
                  onChange={(event) => setVenue(event.target.value)}
                  placeholder="NeurIPS / arXiv"
                  className={INPUT}
                />
              </div>
            </div>
          ) : null}

          <div>
            <label className={LABEL} htmlFor="source-tags">
              Tags <span className="text-zinc-700">comma separated</span>
            </label>
            <input
              id="source-tags"
              value={tags}
              onChange={(event) => setTags(event.target.value)}
              placeholder={kind === 'paper' ? 'peft, lora, reproduction' : 'dataset, eval'}
              className={INPUT}
            />
          </div>

          <div>
            <label className={LABEL} htmlFor="source-detail">
              {copy.detail}
            </label>
            <textarea
              id="source-detail"
              value={detail}
              onChange={(event) => setDetail(event.target.value)}
              placeholder={copy.detailPlaceholder}
              rows={4}
              maxLength={2400}
              className={cx(FIELD, 'thin-scroll min-h-[92px] resize-y py-2 leading-5')}
            />
          </div>
        </div>

        {error ? (
          <p className="mt-3 rounded-md border border-rose/25 bg-rose/[0.06] px-2.5 py-2 text-[10.5px] text-rose">
            {error}
          </p>
        ) : (
          <p className="mt-3 font-mono text-[8.5px] leading-4 text-zinc-600">
            Metrics produced by later runs stay clearly labelled simulated. Source provenance is
            what you type here.
          </p>
        )}
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-line px-4 py-3">
        <span className="font-mono text-[8px] uppercase tracking-[0.12em] text-zinc-700">
          saved to Neon
        </span>
        <div className="flex items-center gap-1.5">
          <Button size="sm" variant="ghost" onClick={close}>
            Cancel
          </Button>
          <Button size="sm" variant="primary" icon={Plus} onClick={submit}>
            Add {meta.label.toLowerCase()}
          </Button>
        </div>
      </div>
    </ModalShell>
  )
}
