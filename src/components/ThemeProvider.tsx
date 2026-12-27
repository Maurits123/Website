'use client'

import { createContext, useContext, useEffect, useState } from 'react'

export type LabMode = 'daylight' | 'cleanroom'

type ThemeProviderProps = {
  children: React.ReactNode
  defaultMode?: LabMode
  storageKey?: string
}

type ThemeProviderState = {
  mode: LabMode
  isCleanroom: boolean
  setMode: (mode: LabMode) => void
  toggleMode: () => void
}

const ThemeProviderContext = createContext<ThemeProviderState>({
  mode: 'daylight',
  isCleanroom: false,
  setMode: () => null,
  toggleMode: () => null,
})

export default function ThemeProvider({
  children,
  defaultMode = 'daylight',
  storageKey = 'validation-bench-mode',
}: ThemeProviderProps) {
  const [mode, setModeState] = useState<LabMode>(defaultMode)

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search)
      const queryMode = params.get('mode')
      if (queryMode === 'cleanroom' || queryMode === 'dark') {
        setModeState('cleanroom')
        return
      }
      if (queryMode === 'daylight' || queryMode === 'light') {
        setModeState('daylight')
        return
      }
      const stored = window.localStorage.getItem(storageKey)
      if (stored === 'cleanroom' || stored === 'daylight') {
        setModeState(stored)
      }
    } catch {
      // Ignore storage access errors in restricted browsers
    }
  }, [storageKey])

  useEffect(() => {
    const root = window.document.documentElement
    root.classList.remove('light', 'dark')
    root.classList.add(mode === 'cleanroom' ? 'dark' : 'light')
  }, [mode])

  const setMode = (next: LabMode) => {
    setModeState(next)
    try {
      window.localStorage.setItem(storageKey, next)
    } catch {
      // Ignore storage access errors
    }
  }

  const toggleMode = () => {
    setMode(mode === 'daylight' ? 'cleanroom' : 'daylight')
  }

  return (
    <ThemeProviderContext.Provider
      value={{
        mode,
        isCleanroom: mode === 'cleanroom',
        setMode,
        toggleMode,
      }}
    >
      {children}
    </ThemeProviderContext.Provider>
  )
}

export const useTheme = () => useContext(ThemeProviderContext)
