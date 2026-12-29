'use client'

import React, { useCallback, useEffect, useRef } from 'react'
import * as THREE from 'three'
import { useGLTF } from '@react-three/drei'
import IntroCanvas from './IntroCanvas'
import type { IntroSyncState } from './IntroScene'
import {
  INTRO_CAPTION,
  PCB_GLB_PATH,
  introDuration,
  lerp,
  smoothstep,
  storyTime,
} from './introTimeline'

interface PowerOnIntroProps {
  phone: boolean
  onMounted: () => void
  onHandoff: () => void
  onScopeHold: (hold: number) => void
  onFinished: (played: boolean) => void
}

const SLOW_GLB_MS = 1500
const SKIP_FADE = 0.28

function projectToScreen(
  world: THREE.Vector3,
  camera: THREE.Camera,
  width: number,
  height: number
): { x: number; y: number } | null {
  const projected = world.clone().project(camera)
  if (projected.z > 1) return null
  return {
    x: (projected.x * 0.5 + 0.5) * width,
    y: (-projected.y * 0.5 + 0.5) * height,
  }
}

function drawGlowPath(
  ctx: CanvasRenderingContext2D,
  points: [number, number][],
  width: number,
  alpha: number
) {
  if (alpha <= 0.01) return
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.beginPath()
  points.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)))
  const layers: [string, number][] = [
    [`rgba(245, 158, 11, ${0.16 * alpha})`, width * 5],
    [`rgba(255, 196, 92, ${0.5 * alpha})`, width * 2.2],
    [`rgba(255, 244, 214, ${0.95 * alpha})`, width],
  ]
  for (const [style, lineWidth] of layers) {
    ctx.strokeStyle = style
    ctx.lineWidth = lineWidth
    ctx.stroke()
  }
  ctx.restore()
}

function traceTarget(w: number, h: number) {
  const scope = document.querySelector('.scope-screen')
  const rect = scope?.getBoundingClientRect()
  if (rect && rect.width > 0 && rect.bottom > 0 && rect.top < h) {
    return {
      x0: rect.left + 2,
      x1: rect.right - 2,
      y: rect.top + rect.height * 0.5,
      onScope: true,
    }
  }
  // Pages without the scope: settle the trace along the header's lower edge.
  const header = document.querySelector('header')?.getBoundingClientRect()
  return {
    x0: w * 0.08,
    x1: w * 0.92,
    y: header ? header.bottom : h * 0.42,
    onScope: false,
  }
}

export default function PowerOnIntro({
  phone,
  onMounted,
  onHandoff,
  onScopeHold,
  onFinished,
}: PowerOnIntroProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const backdropRef = useRef<HTMLDivElement>(null)
  const sceneRef = useRef<HTMLDivElement>(null)
  const captionRef = useRef<HTMLParagraphElement>(null)
  const captionTextRef = useRef<HTMLSpanElement>(null)
  const traceRef = useRef<HTMLCanvasElement>(null)
  const skipButtonRef = useRef<HTMLButtonElement>(null)
  const timeRef = useRef(0)
  const finishedRef = useRef(false)
  const skipAtRef = useRef<number | null>(null)
  const boardReadyRef = useRef(false)
  const slowTimerRef = useRef<number | null>(null)
  const syncRef = useRef<IntroSyncState>({
    pulseWorld: new THREE.Vector3(),
    leaveOrigin: new THREE.Vector3(),
    camera: null,
  })

  const finish = useCallback(
    (played: boolean) => {
      if (finishedRef.current) return
      finishedRef.current = true
      onFinished(played)
    },
    [onFinished]
  )

  const skip = useCallback(() => {
    if (!boardReadyRef.current) {
      finish(false)
      return
    }
    if (skipAtRef.current == null) skipAtRef.current = performance.now()
  }, [finish])

  const onBoardReady = useCallback(() => {
    boardReadyRef.current = true
  }, [])

  const onCanvasReady = useCallback(() => {
    if (slowTimerRef.current != null) return
    slowTimerRef.current = window.setTimeout(() => {
      if (!boardReadyRef.current) finish(false)
    }, SLOW_GLB_MS)
  }, [finish])

  useEffect(() => {
    useGLTF.preload(PCB_GLB_PATH)
    onMounted()
    const guard = window.setTimeout(() => {
      if (!boardReadyRef.current) finish(false)
    }, 4000)
    return () => {
      window.clearTimeout(guard)
      if (slowTimerRef.current != null) window.clearTimeout(slowTimerRef.current)
      slowTimerRef.current = null
    }
  }, [finish, onMounted])

  useEffect(() => {
    const mountedAt = performance.now()
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Tab') return
      skip()
    }
    const onPointer = (event: Event) => {
      const target = event.target as HTMLElement | null
      if (target?.closest('[data-intro-skip]')) return
      skip()
    }
    const onScroll = () => {
      // Ignore the layout settling right after mount or replay.
      if (performance.now() - mountedAt > 250) skip()
    }

    window.addEventListener('keydown', onKey)
    window.addEventListener('pointerdown', onPointer)
    window.addEventListener('wheel', onScroll, { passive: true })
    window.addEventListener('touchmove', onScroll, { passive: true })
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('pointerdown', onPointer)
      window.removeEventListener('wheel', onScroll)
      window.removeEventListener('touchmove', onScroll)
      window.removeEventListener('scroll', onScroll)
    }
  }, [skip])

  useEffect(() => {
    let frame = 0
    let start: number | null = null
    let handedOff = false
    let typed = -1
    const duration = introDuration(phone)

    const tick = (now: number) => {
      frame = window.requestAnimationFrame(tick)
      if (!boardReadyRef.current || finishedRef.current) return
      if (start == null) start = now
      const elapsed = (now - start) / 1000
      const t = storyTime(Math.min(elapsed, duration), phone)
      timeRef.current = t

      const chars = Math.floor(INTRO_CAPTION.length * smoothstep(0.12, 0.74, t))
      if (chars !== typed && captionTextRef.current) {
        typed = chars
        captionTextRef.current.textContent = INTRO_CAPTION.slice(0, chars)
      }

      let skipFade = 0
      if (skipAtRef.current != null) {
        skipFade = smoothstep(0, SKIP_FADE, (now - skipAtRef.current) / 1000)
        if (rootRef.current) rootRef.current.style.opacity = String(1 - skipFade)
      }

      const dissolve = smoothstep(3.4, 3.85, t)
      if (!handedOff && (t >= 3.4 || skipAtRef.current != null)) {
        handedOff = true
        onHandoff()
      }
      if (backdropRef.current) backdropRef.current.style.opacity = String(1 - dissolve)
      if (skipButtonRef.current) skipButtonRef.current.style.opacity = String(1 - smoothstep(3.2, 3.45, t))
      if (sceneRef.current) {
        const sceneIn = smoothstep(0.02, 0.5, t)
        const sceneOut = 1 - smoothstep(2.5, 3.2, t)
        sceneRef.current.style.opacity = String(sceneIn * sceneOut)
      }
      if (captionRef.current) {
        captionRef.current.style.opacity = String(1 - smoothstep(3.0, 3.35, t))
      }

      const hold = (1 - smoothstep(3.62, 4.0, t)) * (1 - skipFade)
      onScopeHold(hold)

      const canvas = traceRef.current
      const ctx = canvas?.getContext('2d')
      if (canvas && ctx) {
        const dpr = Math.min(window.devicePixelRatio || 1, phone ? 1.5 : 2)
        const w = window.innerWidth
        const h = window.innerHeight
        if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
          canvas.width = Math.floor(w * dpr)
          canvas.height = Math.floor(h * dpr)
        }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
        ctx.clearRect(0, 0, w, h)

        const leave = smoothstep(2.18, 2.5, t)
        if (leave > 0.01 && syncRef.current.camera) {
          const target = traceTarget(w, h)
          const origin =
            projectToScreen(syncRef.current.leaveOrigin, syncRef.current.camera, w, h) ?? {
              x: w * 0.5,
              y: h * 0.55,
            }
          const flatten = smoothstep(2.42, 3.0, t)
          const slide = smoothstep(2.9, 3.36, t)
          const fade = target.onScope
            ? 1 - smoothstep(3.5, 3.78, t)
            : 1 - smoothstep(3.45, 3.9, t)

          const headX = lerp(origin.x, w * 0.5, leave)
          const headY = lerp(origin.y, h * 0.48, leave)
          const span = Math.min(w * 0.3, 300) * flatten
          const flatY = lerp(headY, target.y, flatten * 0.6)
          const y = lerp(flatY, target.y, slide)
          const x0 = lerp(headX - span * 0.5, target.x0, slide)
          const x1 = lerp(headX + span * 0.5, target.x1, slide)

          // The tail follows the head off the board and merges into the trace.
          const tail = smoothstep(2.55, 3.1, t)
          const tailX = lerp(origin.x, x0, tail)
          const tailY = lerp(origin.y, y, tail)
          drawGlowPath(
            ctx,
            [
              [tailX, tailY],
              [x0, y],
              [x1, y],
            ],
            2.3,
            Math.min(1, leave * 2) * fade
          )
        }
      }

      if (elapsed >= duration || skipFade >= 1) {
        window.cancelAnimationFrame(frame)
        finish(true)
      }
    }

    frame = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(frame)
  }, [finish, onHandoff, onScopeHold, phone])

  return (
    <div ref={rootRef} data-intro-overlay className="pointer-events-none fixed inset-0 z-[80]">
      <div className="absolute inset-0" aria-hidden="true">
        <div ref={backdropRef} className="absolute inset-0 bg-[#07090c]">
          <div ref={sceneRef} className="absolute inset-0" style={{ opacity: 0 }}>
            <IntroCanvas
              timeRef={timeRef}
              syncRef={syncRef}
              phone={phone}
              onBoardReady={onBoardReady}
              onCanvasReady={onCanvasReady}
            />
          </div>
          <p
            ref={captionRef}
            className="absolute inset-x-0 bottom-[12%] px-6 text-center font-mono text-[11px] uppercase tracking-[0.22em] text-[#f6c56b] sm:text-xs"
          >
            <span ref={captionTextRef} />
            <span className="ml-0.5 inline-block h-3 w-[0.45em] animate-pulse bg-[#f6c56b] align-middle" />
          </p>
        </div>
        <canvas ref={traceRef} className="absolute inset-0 h-full w-full" />
      </div>

      <button
        ref={skipButtonRef}
        type="button"
        data-intro-skip
        onClick={skip}
        className="pointer-events-auto absolute right-4 top-4 z-10 rounded-md border border-white/20 bg-black/45 px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider text-[#f2efe9] backdrop-blur-sm hover:border-[#f59e0b] hover:text-[#f59e0b] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f59e0b]"
      >
        Skip
      </button>
    </div>
  )
}
