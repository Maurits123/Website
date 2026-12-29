'use client'

import React, { useCallback, useEffect, useRef } from 'react'
import * as THREE from 'three'
import IntroCanvas from './IntroCanvas'
import type { IntroSyncState } from './IntroScene'
import {
  INTRO_CAPTION,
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

const SLOW_SCENE_MS = 2500
const HANDOFF_AT = 2.45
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

function strokeGlow(
  ctx: CanvasRenderingContext2D,
  width: number,
  alpha: number
) {
  const layers: [string, number][] = [
    [`rgba(245, 158, 11, ${0.14 * alpha})`, width * 5],
    [`rgba(255, 196, 92, ${0.45 * alpha})`, width * 2.2],
    [`rgba(255, 236, 190, ${0.9 * alpha})`, width],
  ]
  for (const [style, lineWidth] of layers) {
    ctx.strokeStyle = style
    ctx.lineWidth = lineWidth
    ctx.stroke()
  }
}

function hiss(x: number, seed: number, t: number) {
  return (
    Math.sin(x * 23 + seed * 5.1 + t * 17) * 0.5 +
    Math.sin(x * 51 - seed * 2.3 - t * 29) * 0.3 +
    Math.sin(x * 97 + seed * 9.7 + t * 41) * 0.2
  )
}

interface Box {
  x: number
  y: number
  w: number
  h: number
}

/**
 * Draws the DDR5 eye with the same geometry as the scope shader.
 * form 0 is a single noisy waveform; form 1 is the full eye.
 */
function drawEye(
  ctx: CanvasRenderingContext2D,
  box: Box,
  noise: number,
  form: number,
  reveal: number,
  taper: number,
  t: number,
  alpha: number
) {
  if (alpha <= 0.01 || reveal <= 0.01) return
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'

  const eyeOpen = 0.64 * lerp(1, 0.55, noise)
  const steps = Math.max(60, Math.min(180, Math.round(box.w / 4)))
  const traces = 6
  for (let i = 0; i < traces; i++) {
    const fi = (i / (traces - 1)) * 7
    const weight = i === 0 ? 1 : form
    if (weight <= 0.01) continue
    const jitter =
      Math.sin(t * 2.3 + fi * 1.91) * 0.028 +
      (fi - 3.5) * 0.014 +
      noise * (fi - 3.5) * 0.07 +
      noise * 0.12 * Math.sin(t * 7 + fi * 3.3)
    const amp = eyeOpen * (0.92 + 0.08 * Math.cos(fi * 2.1 + t * 0.9))
    ctx.beginPath()
    for (const sign of [1, -1]) {
      for (let s = 0; s <= steps; s++) {
        const u = (s / steps) * reveal
        const x = (u * 2 - 1) * 1.18
        const isi = 0.055 * Math.sin(x * 6.28318 + fi * 1.2) + noise * 0.22 * hiss(x, fi, t)
        const edge = lerp(1, smoothstep(0, 0.18, u) * smoothstep(0, 0.18, reveal - u), taper)
        const wave = edge * sign * (amp * Math.cos(x * Math.PI + sign * jitter * Math.PI) + isi)
        const px = box.x + u * box.w
        const py = box.y + (0.5 - wave * 0.5) * box.h
        if (s === 0) ctx.moveTo(px, py)
        else ctx.lineTo(px, py)
      }
    }
    strokeGlow(ctx, Math.max(1, box.h / 160), alpha * weight * (i === 0 ? lerp(1, 0.6, form) : 0.5))
  }
  ctx.restore()
}

function traceTarget(w: number, h: number): Box & { onScope: boolean } {
  const scope = document.querySelector('.scope-screen')
  const rect = scope?.getBoundingClientRect()
  if (rect && rect.width > 0 && rect.bottom > 0 && rect.top < h) {
    return { x: rect.left, y: rect.top, w: rect.width, h: rect.height, onScope: true }
  }
  // Pages without the scope: clean up the eye in the middle of the screen.
  const bw = Math.min(w * 0.84, 900)
  const bh = Math.min(h * 0.4, bw * 0.5)
  return { x: (w - bw) / 2, y: (h - bh) / 2, w: bw, h: bh, onScope: false }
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
    }, SLOW_SCENE_MS)
  }, [finish])

  useEffect(() => {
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

      const target = traceTarget(window.innerWidth, window.innerHeight)
      const handoffAt = target.onScope ? HANDOFF_AT : 3.55
      const dissolve = smoothstep(handoffAt, handoffAt + 0.4, t)
      if (!handedOff && (t >= handoffAt || skipAtRef.current != null)) {
        handedOff = true
        onHandoff()
      }
      if (backdropRef.current) backdropRef.current.style.opacity = String(1 - dissolve)
      if (skipButtonRef.current) {
        const shown = 1 - smoothstep(handoffAt - 0.25, handoffAt, t)
        skipButtonRef.current.style.opacity = String(shown)
        skipButtonRef.current.style.pointerEvents = shown > 0.05 ? 'auto' : 'none'
      }
      if (sceneRef.current) {
        const sceneIn = smoothstep(0.02, 0.45, t)
        const sceneOut = 1 - smoothstep(1.6, 2.3, t)
        sceneRef.current.style.opacity = String(sceneIn * sceneOut)
      }
      if (captionRef.current) {
        captionRef.current.style.opacity = String(1 - smoothstep(1.8, 2.15, t))
      }

      const noise = 1 - smoothstep(2.6, 3.85, t)
      onScopeHold(noise * (1 - skipFade))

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

        if (t > 0.8 && syncRef.current.camera) {
          const origin =
            projectToScreen(syncRef.current.leaveOrigin, syncRef.current.camera, w, h) ?? {
              x: w * 0.5,
              y: h * 0.5,
            }
          const startW = Math.min(w * 0.7, 640)
          const startH = startW * 0.32
          const lift = smoothstep(0.8, 1.5, t)
          const travel = smoothstep(1.6, HANDOFF_AT, t)
          const from: Box = {
            x: lerp(origin.x, w * 0.5, lift) - startW / 2,
            y: lerp(origin.y, h * (phone ? 0.18 : 0.2), lift) - startH / 2,
            w: startW,
            h: startH,
          }
          const box: Box = {
            x: lerp(from.x, target.x, travel),
            y: lerp(from.y, target.y, travel),
            w: lerp(from.w, target.w, travel),
            h: lerp(from.h, target.h, travel),
          }
          const fade = target.onScope
            ? 1 - smoothstep(HANDOFF_AT + 0.15, HANDOFF_AT + 0.5, t)
            : 1 - smoothstep(3.6, 4.0, t)
          const eyeNoise = target.onScope ? noise : 1 - smoothstep(2.3, 3.4, t)
          drawEye(
            ctx,
            box,
            eyeNoise,
            smoothstep(1.2, 2.3, t),
            smoothstep(0.8, 1.3, t),
            1 - travel,
            t,
            smoothstep(0.8, 1.0, t) * fade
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
