import { useState } from 'react'
import { AnimatePresence } from 'framer-motion'
import Landing from './components/Landing'
import Workspace from './components/Workspace'

export default function App() {
  const [entered, setEntered] = useState(false)

  return (
    <AnimatePresence mode="wait">
      {entered ? (
        <Workspace key="workspace" onExit={() => setEntered(false)} />
      ) : (
        <Landing key="landing" onLaunch={() => setEntered(true)} />
      )}
    </AnimatePresence>
  )
}
