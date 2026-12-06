import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Database, KeyRound, Loader2, Mail, ShieldCheck, UserRound } from 'lucide-react'
import type { AuthResponse } from '../lib/api'
import { friendlyApiError, signIn, signUp } from '../lib/api'
import { BrandMark, Button, ModalShell, cx } from './ui/primitives'

type Mode = 'signup' | 'signin'

const FIELD =
  'h-9 w-full rounded-md border border-line bg-black/35 pl-8 pr-2.5 text-[12px] text-zinc-100 outline-none transition-colors placeholder:text-zinc-600 focus:border-amber/45'

export default function AuthDialog({
  open,
  onClose,
  onUseDemo,
  onAuthenticated,
}: {
  open: boolean
  onClose: () => void
  onUseDemo: () => void
  onAuthenticated: (result: AuthResponse) => void
}) {
  const [mode, setMode] = useState<Mode>('signup')
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<{ message: string; code: string } | null>(null)
  const firstRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!open) return
    const timer = window.setTimeout(() => firstRef.current?.focus(), 100)
    return () => window.clearTimeout(timer)
  }, [open, mode])

  const resetError = () => {
    if (error) setError(null)
  }

  const finish = (result: AuthResponse) => {
    setBusy(false)
    setPassword('')
    setError(null)
    onAuthenticated(result)
  }

  const submit = async () => {
    if (busy) return
    setError(null)

    if (mode === 'signup' && !/^[A-Za-z0-9_.-]{3,24}$/.test(username.trim())) {
      setError({
        code: 'invalid_username',
        message: 'Username must be 3–24 characters: letters, numbers, dot, dash or underscore.',
      })
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError({ code: 'invalid_email', message: 'Enter a valid email address.' })
      return
    }
    if (password.length < 8) {
      setError({ code: 'invalid_password', message: 'Password must be at least 8 characters.' })
      return
    }

    setBusy(true)
    try {
      const result =
        mode === 'signup'
          ? await signUp({
              username: username.trim(),
              email: email.trim().toLowerCase(),
              password,
            })
          : await signIn({ email: email.trim().toLowerCase(), password })
      finish(result)
    } catch (caught) {
      setBusy(false)
      const code =
        caught && typeof caught === 'object' && 'code' in caught
          ? String((caught as { code?: unknown }).code ?? 'request_failed')
          : 'request_failed'
      setError({ message: friendlyApiError(caught), code })
    }
  }

  const setupIssue =
    error?.code === 'database_not_configured' ||
    error?.code === 'database_unavailable' ||
    error?.code === 'network_error'

  return (
    <ModalShell
      open={open}
      onClose={() => {
        if (!busy) onClose()
      }}
      width="max-w-[440px]"
      labelledBy="auth-title"
    >
      <div className="relative overflow-hidden border-b border-line px-5 pb-4 pt-5 pr-12">
        <div
          className="pointer-events-none absolute inset-0 opacity-70"
          style={{
            background:
              'radial-gradient(80% 120% at 12% 0%, rgba(251,191,36,0.09), transparent 62%)',
          }}
        />
        <div className="relative flex items-center gap-2">
          <BrandMark size={22} className="text-amber" />
          <span className="font-mono text-[8px] uppercase tracking-[0.18em] text-zinc-500">
            Neon-backed workspace
          </span>
        </div>
        <h2 id="auth-title" className="relative mt-3 text-[20px] font-semibold tracking-[-0.03em] text-zinc-50">
          {mode === 'signup' ? 'Create your research workspace' : 'Open your workspace'}
        </h2>
        <p className="relative mt-1 text-[11px] leading-5 text-zinc-500">
          {mode === 'signup'
            ? 'One account, one private graph. Your sources and runs persist in Neon.'
            : 'Sign in with the email and password you registered.'}
        </p>
      </div>

      <div className="px-5 py-4">
        <div className="mb-3 grid grid-cols-2 gap-1 rounded-md border border-line bg-white/[0.02] p-0.5">
          {(
            [
              ['signup', 'Create account'],
              ['signin', 'Sign in'],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => {
                setMode(value)
                setError(null)
              }}
              className={cx(
                'h-7 rounded text-[11px] font-medium transition-colors',
                mode === value
                  ? 'bg-white/[0.08] text-zinc-100'
                  : 'text-zinc-500 hover:text-zinc-200',
              )}
            >
              {label}
            </button>
          ))}
        </div>

        <form
          onSubmit={(event) => {
            event.preventDefault()
            void submit()
          }}
          className="grid gap-2.5"
        >
          {mode === 'signup' ? (
            <div>
              <label className="mb-1 block font-mono text-[8px] uppercase tracking-[0.14em] text-zinc-600">
                Username
              </label>
              <div className="relative">
                <UserRound className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-600" />
                <input
                  ref={mode === 'signup' ? firstRef : undefined}
                  value={username}
                  onChange={(event) => {
                    setUsername(event.target.value)
                    resetError()
                  }}
                  placeholder="ayush"
                  autoComplete="username"
                  maxLength={24}
                  className={FIELD}
                />
              </div>
            </div>
          ) : null}

          <div>
            <label className="mb-1 block font-mono text-[8px] uppercase tracking-[0.14em] text-zinc-600">
              Email
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-600" />
              <input
                ref={mode === 'signin' ? firstRef : undefined}
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value)
                  resetError()
                }}
                placeholder="you@lab.edu"
                type="email"
                autoComplete="email"
                maxLength={254}
                className={FIELD}
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block font-mono text-[8px] uppercase tracking-[0.14em] text-zinc-600">
              Password
            </label>
            <div className="relative">
              <KeyRound className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-600" />
              <input
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value)
                  resetError()
                }}
                placeholder={mode === 'signup' ? 'At least 8 characters' : '••••••••'}
                type="password"
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                maxLength={200}
                className={FIELD}
              />
            </div>
          </div>

          {error ? (
            <div className="rounded-md border border-rose/25 bg-rose/[0.06] px-2.5 py-2">
              <p className="text-[10.5px] leading-4 text-rose">{error.message}</p>
              {setupIssue ? (
                <div className="mt-2 rounded border border-line bg-black/25 px-2 py-1.5 font-mono text-[8.5px] leading-4 text-zinc-500">
                  Connect Neon: add <span className="text-zinc-300">DATABASE_URL</span> to{' '}
                  <span className="text-zinc-300">.env.local</span>, then restart{' '}
                  <span className="text-zinc-300">npm run dev</span>. See{' '}
                  <span className="text-zinc-300">.env.example</span>.
                </div>
              ) : null}
            </div>
          ) : null}

          <Button
            type="submit"
            size="md"
            variant="primary"
            icon={busy ? Loader2 : ArrowRight}
            disabled={busy}
            className="mt-0.5 w-full"
          >
            {busy
              ? mode === 'signup'
                ? 'Creating workspace…'
                : 'Signing in…'
              : mode === 'signup'
                ? 'Create workspace'
                : 'Sign in'}
          </Button>
        </form>

        <div className="mt-3 flex items-start gap-2 rounded-md border border-line bg-white/[0.015] px-2.5 py-2">
          <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald/80" />
          <p className="text-[9.5px] leading-4 text-zinc-500">
            Passwords are hashed with scrypt on the server. The Neon URL never reaches the browser.
            Demo mode stays available from the landing page.
          </p>
        </div>

        <div className="mt-3 flex items-center justify-between font-mono text-[8px] uppercase tracking-[0.1em] text-zinc-700">
          <span className="inline-flex items-center gap-1">
            <Database className="h-2.5 w-2.5" />
            {mode === 'signup' ? 'new workspace' : 'existing workspace'}
          </span>
          <button
            type="button"
            onClick={onUseDemo}
            className="normal-case tracking-normal text-zinc-500 transition-colors hover:text-zinc-200"
          >
            Use demo instead
          </button>
        </div>
      </div>
    </ModalShell>
  )
}
