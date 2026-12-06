import { useEffect, useMemo, useState, type Dispatch } from 'react'
import {
  Check,
  Copy,
  Download,
  FileCode2,
  FileText,
  HardDriveDownload,
} from 'lucide-react'
import type { WorkspaceState } from '../types'
import type { WorkspaceAction } from '../state/reducer'
import {
  buildJson,
  buildMarkdown,
  copyText,
  downloadFile,
  exportFilename,
} from '../lib/export'
import { Button, ModalShell, SectionLabel, cx } from './ui/primitives'

type Props = {
  state: WorkspaceState
  dispatch: Dispatch<WorkspaceAction>
}

export default function ExportDialog({ state, dispatch }: Props) {
  const open = state.modal === 'export'
  const [tab, setTab] = useState<'md' | 'json'>('md')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (open) {
      setTab('md')
      setCopied(false)
    }
  }, [open])

  useEffect(() => {
    if (!copied) return
    const timer = window.setTimeout(() => setCopied(false), 2200)
    return () => window.clearTimeout(timer)
  }, [copied])

  const content = useMemo(
    () => (tab === 'md' ? buildMarkdown(state) : buildJson(state)),
    [state, tab],
  )
  const sizeKb = Math.max(1, Math.round(new Blob([content]).size / 1024))
  const filename = exportFilename(tab)
  const mime = tab === 'md' ? 'text/markdown' : 'application/json'

  const onCopy = async () => {
    const ok = await copyText(content)
    setCopied(ok)
    dispatch({
      type: 'TOAST',
      toast: ok
        ? { tone: 'ok', title: 'Copied to clipboard', detail: `${filename} · ${sizeKb} KB` }
        : { tone: 'error', title: 'Copy failed', detail: 'Use Download instead.' },
    })
  }

  const onDownload = () => {
    downloadFile(filename, content, mime)
    dispatch({
      type: 'TOAST',
      toast: { tone: 'ok', title: 'Export downloaded', detail: filename },
    })
  }

  return (
    <ModalShell
      open={open}
      onClose={() => dispatch({ type: 'SET_MODAL', modal: null })}
      width="max-w-3xl"
      labelledBy="export-title"
    >
      <div className="flex items-start gap-3 border-b border-line px-4 py-3.5 pr-12">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-amber/25 bg-amber/10 text-amber">
          <HardDriveDownload className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <h2 id="export-title" className="text-[14px] font-semibold text-zinc-100">
            Export workspace
          </h2>
          <p className="mt-0.5 text-[10.5px] leading-4 text-zinc-500">
            A full research trail: sources, topic map, runs, suggestions, memories and agent
            decisions. Generated locally — nothing leaves the browser.
          </p>
        </div>
        <span className="ml-auto hidden shrink-0 rounded border border-line bg-white/[0.03] px-1.5 py-1 font-mono text-[8px] uppercase tracking-wider text-zinc-500 sm:block">
          {state.journey.status === 'done' ? 'loop complete' : `journey ${state.journey.status}`}
        </span>
      </div>

      <div className="flex items-center gap-1 border-b border-line-soft px-4 py-2">
        {(
          [
            ['md', 'Markdown', FileText],
            ['json', 'JSON', FileCode2],
          ] as const
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={cx(
              'inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-[10.5px] font-medium transition-colors',
              tab === id
                ? 'bg-white/[0.08] text-zinc-100'
                : 'text-zinc-500 hover:bg-white/[0.035] hover:text-zinc-300',
            )}
          >
            <Icon className="h-3 w-3" />
            {label}
          </button>
        ))}
        <span className="ml-2 font-mono text-[8px] text-zinc-600">
          {filename} · {sizeKb} KB
        </span>
        <span className="ml-auto flex items-center gap-1 font-mono text-[8px] text-amber/70">
          <span className="h-1 w-1 rounded-full bg-amber" />
          metrics labelled simulated
        </span>
      </div>

      <div className="px-4 py-3">
        <div className="mb-1.5 flex items-center justify-between">
          <SectionLabel>{tab === 'md' ? 'Markdown preview' : 'JSON preview'}</SectionLabel>
          <span className="font-mono text-[8px] text-zinc-600">read-only snapshot</span>
        </div>
        <pre className="thin-scroll max-h-[46vh] min-h-[220px] overflow-auto rounded-lg border border-line bg-black/40 p-3 font-mono text-[9.5px] leading-[1.65] text-zinc-400">
          <code>{content}</code>
        </pre>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-line px-4 py-3">
        <p className="min-w-0 flex-1 font-mono text-[8.5px] leading-3.5 text-zinc-600">
          No auth, backend or external database · paper metadata is real, claimed paper results are
          never invented.
        </p>
        <Button
          size="sm"
          variant="outline"
          icon={copied ? Check : Copy}
          onClick={onCopy}
          className={copied ? 'border-emerald/40 text-emerald' : undefined}
        >
          {copied ? 'Copied' : 'Copy'}
        </Button>
        <Button size="sm" variant="primary" icon={Download} onClick={onDownload}>
          Download .{tab}
        </Button>
      </div>
    </ModalShell>
  )
}
