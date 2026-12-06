import { useCallback, useEffect, useMemo, useState } from 'react'
import { AnimatePresence } from 'framer-motion'
import Landing from './components/Landing'
import Workspace from './components/Workspace'
import AuthDialog from './components/AuthDialog'
import { createRealState, hydrateRealState } from './data/real'
import type { AuthResponse } from './lib/api'
import { ApiError, getSession, getWorkspace, signOut } from './lib/api'

type Screen = 'landing' | 'demo' | 'real'

function savedTime(iso: string | null | undefined): string | null {
  if (!iso) return null
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return null
  return date.toTimeString().slice(0, 8)
}

export default function App() {
  const [screen, setScreen] = useState<Screen>('landing')
  const [session, setSession] = useState<AuthResponse | null>(null)
  const [authOpen, setAuthOpen] = useState(false)
  const [entering, setEntering] = useState(false)
  const [entryError, setEntryError] = useState<string | null>(null)

  useEffect(() => {
    let alive = true
    void getSession().then((result) => {
      if (alive && result) setSession(result)
    })
    return () => {
      alive = false
    }
  }, [])

  const realState = useMemo(() => {
    if (!session) return null
    const base = createRealState(session.user.username)
    return hydrateRealState(
      base,
      session.workspace.state,
      session.workspace.state ? savedTime(session.workspace.updatedAt) : null,
    )
  }, [session])

  const enterReal = useCallback(async () => {
    setEntryError(null)
    if (!session) {
      setAuthOpen(true)
      return
    }

    setEntering(true)
    try {
      const workspace = await getWorkspace()
      setSession((current) => (current ? { ...current, workspace } : current))
      setScreen('real')
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        setSession(null)
        setAuthOpen(true)
      } else {
        setEntryError(
          error instanceof Error
            ? error.message
            : 'Could not open the workspace. Check the server and Neon connection.',
        )
      }
    } finally {
      setEntering(false)
    }
  }, [session])

  const enterDemo = useCallback(() => {
    setAuthOpen(false)
    setEntryError(null)
    setScreen('demo')
  }, [])

  const handleAuthenticated = useCallback((result: AuthResponse) => {
    setSession(result)
    setAuthOpen(false)
    setEntryError(null)
    setScreen('real')
  }, [])

  const handleSignOut = useCallback(async () => {
    try {
      await signOut()
    } catch {
      // The local session is cleared even if the network request fails.
    }
    setSession(null)
    setScreen('landing')
  }, [])

  return (
    <>
      <AnimatePresence mode="wait">
        {screen === 'demo' ? (
          <Workspace
            key="workspace-demo"
            mode="demo"
            onExit={() => setScreen('landing')}
          />
        ) : screen === 'real' && session && realState ? (
          <Workspace
            key={`workspace-real-${session.user.id}`}
            mode="real"
            user={session.user}
            initialState={realState}
            onExit={() => setScreen('landing')}
            onSignOut={() => void handleSignOut()}
          />
        ) : (
          <Landing
            key="landing"
            onLaunch={() => void enterReal()}
            onDemo={enterDemo}
            user={session?.user.username ?? null}
            busy={entering}
            error={entryError}
          />
        )}
      </AnimatePresence>

      <AuthDialog
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        onUseDemo={enterDemo}
        onAuthenticated={handleAuthenticated}
      />
    </>
  )
}
