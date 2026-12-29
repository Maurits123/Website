'use client'

import React, {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
} from 'react'
import {
  BENCH_CHAPTERS,
  ChapterId,
  DUT_METADATA,
  DutCartridgeId,
  OscilloscopeMode,
} from '@/data/portfolio'

interface ProbeCoordinates {
  x: number
  y: number
}

interface BenchContextValue {
  introRun: number
  replayIntro: () => void
  introAvailable: boolean
  setIntroAvailable: (available: boolean) => void
  /** 1 holds the scope on a flat center trace; 0 shows the live signal. */
  scopeHandoffRef: React.MutableRefObject<number>
  activeChapter: ChapterId
  setActiveChapterFromScroll: (chapter: ChapterId) => void
  navigateToChapter: (chapter: ChapterId) => void
  shaderMode: OscilloscopeMode
  setShaderMode: (mode: OscilloscopeMode) => void
  activeDut: DutCartridgeId
  setActiveDut: (dut: DutCartridgeId) => void
  inspectArtifact: (dut: DutCartridgeId, shader?: OscilloscopeMode) => void
  openOnBench: (dut: DutCartridgeId, shader?: OscilloscopeMode) => void
  cycleDut: () => void
  pcbFlipped: boolean
  togglePcbFlip: () => void
  selectedProjectId: string | null
  setSelectedProjectId: (id: string | null) => void
  isResumeOpen: boolean
  setIsResumeOpen: (open: boolean) => void
  probeRef: React.MutableRefObject<ProbeCoordinates>
  probeReadoutCoords: ProbeCoordinates
  updateProbeCoords: (x: number, y: number) => void
}

const DUT_ORDER: DutCartridgeId[] = [
  'ddr-module',
  'business-card-pcb',
  'mems-probe',
  'sofa-minipc',
  'dune-monograph',
]

const BenchContext = createContext<BenchContextValue | null>(null)

export function BenchProvider({ children }: { children: React.ReactNode }) {
  const [activeChapter, setActiveChapter] = useState<ChapterId>('profile')
  const [shaderMode, setShaderMode] = useState<OscilloscopeMode>(0)
  const [activeDut, setActiveDut] = useState<DutCartridgeId>('ddr-module')
  const [pcbFlipped, setPcbFlipped] = useState(false)
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null)
  const [isResumeOpen, setIsResumeOpen] = useState(false)
  const [introRun, setIntroRun] = useState(0)
  const [introAvailable, setIntroAvailable] = useState(false)
  const scopeHandoffRef = useRef(0)
  const replayIntro = useCallback(() => setIntroRun((run) => run + 1), [])

  const probeRef = useRef<ProbeCoordinates>({ x: 0.5, y: 0.5 })
  const lastHudUpdateRef = useRef<number>(0)
  const [probeReadoutCoords, setProbeReadoutCoords] = useState<ProbeCoordinates>({
    x: 0.5,
    y: 0.5,
  })

  const manualLockUntilRef = useRef<number>(0)

  const updateProbeCoords = useCallback((x: number, y: number) => {
    const clampedX = Math.max(0, Math.min(1, x))
    const clampedY = Math.max(0, Math.min(1, y))
    probeRef.current.x = clampedX
    probeRef.current.y = clampedY

    const now = performance.now()
    if (now - lastHudUpdateRef.current > 75) {
      lastHudUpdateRef.current = now
      setProbeReadoutCoords({ x: clampedX, y: clampedY })
    }
  }, [])

  const applyChapterDefaults = useCallback((chapterId: ChapterId) => {
    const found = BENCH_CHAPTERS.find((c) => c.id === chapterId)
    if (found) {
      setShaderMode(found.defaultShader)
      setActiveDut(found.defaultDut)
    }
  }, [])

  const setActiveChapterFromScroll = useCallback(
    (chapterId: ChapterId) => {
      if (performance.now() < manualLockUntilRef.current) return
      setActiveChapter((prev) => {
        if (prev !== chapterId) {
          applyChapterDefaults(chapterId)
        }
        return chapterId
      })
    },
    [applyChapterDefaults]
  )

  const navigateToChapter = useCallback(
    (chapterId: ChapterId) => {
      manualLockUntilRef.current = performance.now() + 900
      setActiveChapter(chapterId)
      applyChapterDefaults(chapterId)
      if (typeof document !== 'undefined') {
        const el = document.getElementById(`chapter-${chapterId}`)
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' })
        }
      }
    },
    [applyChapterDefaults]
  )

  const inspectArtifact = useCallback(
    (dut: DutCartridgeId, explicitShader?: OscilloscopeMode) => {
      setActiveDut(dut)
      setShaderMode(explicitShader ?? DUT_METADATA[dut].shaderMode)
    },
    []
  )

  // Keep the chosen artifact when arriving on the home page from another route.
  const openOnBench = useCallback(
    (dut: DutCartridgeId, explicitShader?: OscilloscopeMode) => {
      manualLockUntilRef.current = performance.now() + 1500
      setActiveChapter('projects')
      inspectArtifact(dut, explicitShader)
    },
    [inspectArtifact]
  )

  const cycleDut = useCallback(() => {
    setActiveDut((prev) => {
      const idx = DUT_ORDER.indexOf(prev)
      const next = DUT_ORDER[(idx + 1) % DUT_ORDER.length]
      setShaderMode(DUT_METADATA[next].shaderMode)
      return next
    })
  }, [])

  const togglePcbFlip = useCallback(() => {
    setPcbFlipped((prev) => !prev)
  }, [])

  return (
    <BenchContext.Provider
      value={{
        introRun,
        replayIntro,
        introAvailable,
        setIntroAvailable,
        scopeHandoffRef,
        activeChapter,
        setActiveChapterFromScroll,
        navigateToChapter,
        shaderMode,
        setShaderMode,
        activeDut,
        setActiveDut,
        inspectArtifact,
        openOnBench,
        cycleDut,
        pcbFlipped,
        togglePcbFlip,
        selectedProjectId,
        setSelectedProjectId,
        isResumeOpen,
        setIsResumeOpen,
        probeRef,
        probeReadoutCoords,
        updateProbeCoords,
      }}
    >
      {children}
    </BenchContext.Provider>
  )
}

export function useBench() {
  const ctx = useContext(BenchContext)
  if (!ctx) {
    throw new Error('useBench must be used inside BenchProvider')
  }
  return ctx
}
