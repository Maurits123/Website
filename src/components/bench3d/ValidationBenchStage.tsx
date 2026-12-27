'use client'

import React, { useEffect, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { PerformanceMonitor } from '@react-three/drei'
import { RotateCw } from 'lucide-react'
import {
  BENCH_CHAPTERS,
  DUT_METADATA,
  DutCartridgeId,
  OscilloscopeMode,
  SHADER_PRESETS,
} from '@/data/portfolio'
import { useTheme } from '@/components/ThemeProvider'
import { useBench } from '@/components/BenchContext'
import ValidationConsoleScene from './ValidationConsoleScene'

const SHADER_SHORT_PILLS: { mode: OscilloscopeMode; label: string }[] = [
  { mode: 0, label: 'DDR5 EYE' },
  { mode: 1, label: '13.56MHz S11' },
  { mode: 2, label: 'MEMS FFT' },
  { mode: 3, label: 'SOFAOS CEC' },
  { mode: 4, label: 'DUNE WAVE' },
]

const DUT_SHORT_PILLS: { id: DutCartridgeId; label: string }[] = [
  { id: 'ddr-module', label: 'HBM/DDR' },
  { id: 'business-card-pcb', label: 'NFC PCB' },
  { id: 'mems-probe', label: 'MEMS PROBE' },
  { id: 'sofa-minipc', label: 'MINI-PC' },
  { id: 'dune-monograph', label: 'MONOGRAPH' },
]

function detectWebGL(): boolean {
  if (typeof window === 'undefined') return true
  try {
    const canvas = document.createElement('canvas')
    return Boolean(
      window.WebGL2RenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl'))
    )
  } catch {
    return false
  }
}

export default function ValidationBenchStage() {
  const { isCleanroom, toggleMode } = useTheme()
  const {
    activeChapter,
    navigateToChapter,
    shaderMode,
    setShaderMode,
    activeDut,
    inspectArtifact,
    cycleDut,
    pcbFlipped,
    togglePcbFlip,
    probeRef,
    probeReadoutCoords,
    updateProbeCoords,
  } = useBench()

  const [dpr, setDpr] = useState<number>(1.5)
  const [reducedMotion, setReducedMotion] = useState(false)
  const [webglSupported, setWebglSupported] = useState(true)

  useEffect(() => {
    setWebglSupported(detectWebGL())
    setDpr(Math.min(2, window.devicePixelRatio || 1.5))
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReducedMotion(mq.matches)
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches)
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [])

  const preset = SHADER_PRESETS[shaderMode]
  const dutMeta = DUT_METADATA[activeDut]
  const readout = preset.formatReadout(probeReadoutCoords.x, probeReadoutCoords.y)
  const activeChapObj =
    BENCH_CHAPTERS.find((c) => c.id === activeChapter) ?? BENCH_CHAPTERS[0]

  return (
    <div className="instrument-panel relative flex h-full w-full flex-col overflow-hidden">
      {/* Top Instrument Bezel Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <span
            className={`inline-block h-2 w-2 rounded-full ${
              isCleanroom
                ? 'bg-bench-cyan shadow-[0_0_8px_#38BDF8]'
                : 'bg-bench-pcb shadow-[0_0_6px_#0F5132]'
            }`}
          />
          <span className="font-mono text-[11px] font-semibold uppercase tracking-wider">
            {preset.code}
          </span>
          <span className="hidden font-mono text-[11px] text-[var(--ink-muted)] sm:inline">
            {`// ${preset.title}`}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {activeDut === 'business-card-pcb' && (
            <button
              type="button"
              onClick={togglePcbFlip}
              className="inline-flex items-center gap-1 rounded border border-bench-orange/50 bg-bench-orange/10 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-bench-orange transition-colors hover:bg-bench-orange hover:text-white dark:border-bench-amber/50 dark:bg-bench-amber/15 dark:text-bench-amber"
              title="Flip KiCad BusinessCardPCB between F.Cu and B.Cu"
            >
              <RotateCw className="h-2.5 w-2.5" />
              <span>{pcbFlipped ? 'BACK (B.CU)' : 'FRONT (F.CU)'}</span>
            </button>
          )}
          <span className="rounded border border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-bench-orange dark:text-bench-amber">
            {activeChapObj.label}
          </span>
          <button
            type="button"
            onClick={toggleMode}
            className="rounded border border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider transition-colors hover:border-bench-orange"
            title="Flip physical Cleanroom / Daylight Studio switch"
          >
            {isCleanroom ? 'CLEANROOM ON' : 'STUDIO DAYLIGHT'}
          </button>
        </div>
      </div>

      {/* Signal & DUT Selector Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] bg-[var(--surface-elevated)]/60 px-4 py-1.5">
        <div
          className="flex flex-wrap items-center gap-1"
          role="group"
          aria-label="Oscilloscope Signal Mode"
        >
          <span className="mr-1 font-mono text-[10px] uppercase text-[var(--ink-muted)]">
            SIG:
          </span>
          {SHADER_SHORT_PILLS.map((pill) => {
            const active = shaderMode === pill.mode
            return (
              <button
                key={pill.mode}
                type="button"
                onClick={() => setShaderMode(pill.mode)}
                className={`rounded px-2 py-0.5 font-mono text-[10px] uppercase transition-all ${
                  active
                    ? 'bg-bench-orange font-semibold text-white dark:bg-bench-amber dark:text-bench-obsidian'
                    : 'text-[var(--ink-secondary)] hover:bg-black/5 dark:hover:bg-white/5'
                }`}
              >
                {pill.label}
              </button>
            )
          })}
        </div>

        <div
          className="flex flex-wrap items-center gap-1"
          role="group"
          aria-label="DUT Chuck Cartridge"
        >
          <span className="mr-1 font-mono text-[10px] uppercase text-[var(--ink-muted)]">
            DUT:
          </span>
          {DUT_SHORT_PILLS.map((pill) => {
            const active = activeDut === pill.id
            return (
              <button
                key={pill.id}
                type="button"
                onClick={() => inspectArtifact(pill.id)}
                className={`rounded px-1.5 py-0.5 font-mono text-[10px] uppercase transition-all ${
                  active
                    ? 'border border-bench-orange/60 bg-bench-orange/15 font-semibold text-bench-orange dark:border-bench-cyan/60 dark:bg-bench-cyan/15 dark:text-bench-cyan'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                }`}
              >
                {pill.label}
              </button>
            )
          })}
        </div>
      </div>

      {/* Center 3D WebGL Validation Bench Viewport */}
      <div className="bench-grid-bg relative min-h-[340px] w-full flex-1 select-none sm:min-h-[410px]">
        {webglSupported ? (
          <Canvas
            shadows
            dpr={dpr}
            frameloop="always"
            camera={{ position: [0, 3.35, 3.85], fov: 34, near: 0.1, far: 30 }}
            gl={{
              antialias: true,
              alpha: true,
              preserveDrawingBuffer: true,
              powerPreference: 'high-performance',
            }}
          >
            <PerformanceMonitor
              onDecline={() => setDpr(1)}
              onIncline={() => setDpr(Math.min(2, window.devicePixelRatio || 1.5))}
            />
            <ValidationConsoleScene
              activeChapter={activeChapter}
              onSelectChapter={navigateToChapter}
              shaderMode={shaderMode}
              activeDut={activeDut}
              onCycleDut={cycleDut}
              pcbFlipped={pcbFlipped}
              onTogglePcbFlip={togglePcbFlip}
              isCleanroom={isCleanroom}
              onToggleCleanroom={toggleMode}
              probeRef={probeRef}
              onProbeMove={updateProbeCoords}
              reducedMotion={reducedMotion}
            />
          </Canvas>
        ) : (
          <div
            className="flex h-full min-h-[340px] flex-col items-center justify-center p-6 text-center"
            onMouseMove={(e) => {
              const rect = e.currentTarget.getBoundingClientRect()
              updateProbeCoords(
                (e.clientX - rect.left) / rect.width,
                1 - (e.clientY - rect.top) / rect.height
              )
            }}
          >
            <div className="paper-card max-w-md p-5 font-mono text-xs">
              <p className="font-semibold uppercase text-bench-orange">{preset.title}</p>
              <p className="mt-1 text-[var(--ink-secondary)]">{dutMeta.name}</p>
              <p className="mt-2 text-[11px] text-[var(--ink-muted)]">
                Interactive telemetry mode active ({readout.primaryValue} ·{' '}
                {readout.secondaryValue})
              </p>
            </div>
          </div>
        )}

        {/* Subtle Floating Corner Reticle Labels */}
        <div className="pointer-events-none absolute left-3 top-3 flex flex-col gap-1">
          <span className="rounded bg-black/65 px-2 py-0.5 font-mono text-[10px] tracking-wider text-amber-400 backdrop-blur-sm">
            {preset.channelA}
          </span>
          <span className="rounded bg-black/65 px-2 py-0.5 font-mono text-[10px] tracking-wider text-sky-300 backdrop-blur-sm">
            {preset.channelB}
          </span>
        </div>

        <div className="pointer-events-none absolute right-3 top-3 text-right">
          <span className="rounded bg-black/65 px-2 py-0.5 font-mono text-[10px] tracking-wider text-emerald-300 backdrop-blur-sm">
            {dutMeta.partNumber}
          </span>
        </div>

        <div className="pointer-events-none absolute bottom-2.5 left-3 right-3 flex items-center justify-between font-mono text-[10px] text-[var(--ink-muted)]">
          <span className="rounded bg-[var(--surface-elevated)]/85 px-2 py-0.5 backdrop-blur-sm">
            PROBE X:{(probeReadoutCoords.x * 100).toFixed(0)}% Y:
            {(probeReadoutCoords.y * 100).toFixed(0)}%
          </span>
          <span className="hidden rounded bg-[var(--surface-elevated)]/85 px-2 py-0.5 backdrop-blur-sm sm:inline">
            {activeDut === 'business-card-pcb'
              ? 'CLICK KICAD PCB TO FLIP FRONT/BACK · MOVE TO PROBE S11'
              : 'MOVE POINTER TO PROBE · CLICK KNOB / KEYS / DUT / SWITCH'}
          </span>
        </div>
      </div>

      {/* Bottom Live Instrument Telemetry Readout */}
      <div className="grid grid-cols-2 gap-2 border-t border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-4 py-2.5 sm:grid-cols-4">
        <div>
          <div className="font-mono text-[9px] uppercase tracking-wider text-[var(--ink-muted)]">
            {readout.primaryLabel}
          </div>
          <div className="font-mono text-xs font-semibold text-bench-orange dark:text-bench-amber">
            {readout.primaryValue}
          </div>
        </div>
        <div>
          <div className="font-mono text-[9px] uppercase tracking-wider text-[var(--ink-muted)]">
            {readout.secondaryLabel}
          </div>
          <div className="font-mono text-xs font-semibold">{readout.secondaryValue}</div>
        </div>
        <div>
          <div className="font-mono text-[9px] uppercase tracking-wider text-[var(--ink-muted)]">
            ACTIVE CHUCK ARTIFACT
          </div>
          <div className="truncate font-mono text-xs font-medium" title={dutMeta.name}>
            {dutMeta.name}
          </div>
        </div>
        <div className="flex flex-col justify-center sm:items-end">
          <div className="font-mono text-[9px] uppercase tracking-wider text-[var(--ink-muted)]">
            BENCH STATUS
          </div>
          <div className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-bench-pcb dark:text-bench-cyan">
            <span className="h-1.5 w-1.5 rounded-full bg-current" />
            {readout.status}
          </div>
        </div>
      </div>
    </div>
  )
}
