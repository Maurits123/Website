'use client'

import React, { useCallback, useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { useGLTF } from '@react-three/drei'
import IntroCanvas from './IntroCanvas'
import type { IntroSyncState } from './IntroScene'
import {
  INTRO_CAPTION,
  PCB_GLB_PATH,
  detectWebGL,
  introDuration,
  isPhoneViewport,
  smoothstep,
  storyTime,
} from './introTimeline'

interface PowerOnIntroProps {
  onFinished?: () => void
}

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

function drawGlowLine(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  width: number,
  alpha: number
) {
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  ctx.lineCap = 'round'
  ctx.strokeStyle = `rgba(245, 158, 11, ${0.18 * alpha})`
  ctx.lineWidth = width * 5.5
  ctx.beginPath()
  ctx.moveTo(x0, y0)
  ctx.lineTo(x1, y1)
  ctx.stroke()
  ctx.strokeStyle = `rgba(255, 196, 92, ${0.55 * alpha})`
  ctx.lineWidth = width * 2.2
  ctx.beginPath()
  ctx.moveTo(x0, y0)
  ctx.lineTo(x1, y1)
  ctx.stroke()
  ctx.strokeStyle = `rgba(255, 244, 214, ${0.95 * alpha})`
  ctx.lineWidth = width
  ctx.beginPath()
  ctx.moveTo(x0, y0)
  ctx.lineTo(x1, y1)
  ctx.stroke()
  ctx.restore()
}

export default function PowerOnIntro({ onFinished }: PowerOnIntroProps) {
  const [phone, setPhone] = useState(false)
  const [visible, setVisible] = useState(true)
  const [canvasReady, setCanvasReady] = useState(false)
  const [caption, setCaption] = useState('')
  const [skipVisible, setSkipVisible] = useState(true)
  const overlayRef = useRef<HTMLDivElement>(null)
  const traceRef = useRef<HTMLCanvasElement>(null)
  const timeRef = useRef(0)
  const startRef = useRef<number | null>(null)
  const finishedRef = useRef(false)
  const skipRef = useRef(false)
  const boardReadyRef = useRef(false)
  const boardReadyAtRef = useRef<number | null>(null)
  const syncRef = useRef<IntroSyncState>({
    pulseWorld: new THREE.Vector3(),
    leaveOrigin: new THREE.Vector3(),
    camera: null,
  })

  const finish = useCallback(() => {
    if (finishedRef.current) return
    finishedRef.current = true
    setVisible(false)
    onFinished?.()
  }, [onFinished])

  const skip = useCallback(() => {
    skipRef.current = true
  }, [])

  const onBoardReady = useCallback(() => {
    boardReadyRef.current = true
    boardReadyAtRef.current = performance.now()
  }, [])

  useEffect(() => {
    setPhone(isPhoneViewport())
    useGLTF.preload(PCB_GLB_PATH)
    if (!detectWebGL()) {
      finish()
      return
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      finish()
      return
    }

    if (!canvasReady) return

    const slowTimer = window.setTimeout(() => {
      if (!boardReadyRef.current) finish()
    }, 1500)

    return () => window.clearTimeout(slowTimer)
  }, [canvasReady, finish])

  useEffect(() => {
    if (!visible) return

    const onKey = () => skip()
    const onPointer = (event: Event) => {
      const target = event.target as HTMLElement | null
      if (target?.closest('[data-intro-skip]')) return
      skip()
    }
    const onScroll = () => skip()

    window.addEventListener('keydown', onKey)
    window.addEventListener('pointerdown', onPointer)
    window.addEventListener('wheel', onScroll, { passive: true })
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('pointerdown', onPointer)
      window.removeEventListener('wheel', onScroll)
      window.removeEventListener('scroll', onScroll)
    }
  }, [skip, visible])

  useEffect(() => {
    if (!visible) return
    let frame = 0

    const tick = (now: number) => {
      if (!boardReadyRef.current) {
        frame = window.requestAnimationFrame(tick)
        return
      }
      if (startRef.current == null) startRef.current = now
      const phoneNow = isPhoneViewport()
      const duration = introDuration(phoneNow)
      let elapsed = (now - startRef.current) / 1000

      if (skipRef.current) {
        elapsed = Math.max(elapsed, duration - 0.28)
        if (startRef.current != null) {
          startRef.current = now - elapsed * 1000
        }
      }

      timeRef.current = storyTime(Math.min(elapsed, duration), phoneNow)
      const t = timeRef.current

      const typed = Math.floor(
        INTRO_CAPTION.length * smoothstep(0.12, 0.74, t)
      )
      setCaption(INTRO_CAPTION.slice(0, typed))

      const overlay = overlayRef.current
      if (overlay) {
        const dissolve = skipRef.current
          ? smoothstep(duration - 0.28, duration, elapsed)
          : smoothstep(3.4, 4.0, t)
        overlay.style.opacity = String(1 - dissolve)
      }

      const canvas = traceRef.current
      if (canvas) {
        const dpr = Math.min(window.devicePixelRatio || 1, phoneNow ? 1.5 : 2)
        const w = window.innerWidth
        const h = window.innerHeight
        if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
          canvas.width = Math.floor(w * dpr)
          canvas.height = Math.floor(h * dpr)
          canvas.style.width = `${w}px`
          canvas.style.height = `${h}px`
        }
        const ctx = canvas.getContext('2d')
        if (ctx) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
          ctx.clearRect(0, 0, w, h)

          const leave = smoothstep(2.18, 2.42, t)
          const flatten = smoothstep(2.42, 3.02, t)
          const slide = smoothstep(2.96, 3.32, t)
          const streakFade = 1 - smoothstep(3.18, 3.42, t)
          const fade = 1 - smoothstep(3.78, 3.98, t)
          const alpha = leave * fade

          if (alpha > 0.01 && syncRef.current.camera) {
            const origin =
              projectToScreen(
                syncRef.current.leaveOrigin,
                syncRef.current.camera,
                w,
                h
              ) ?? { x: w * 0.5, y: h * 0.55 }

            const scope = document.querySelector('.scope-screen')
            const rect = scope?.getBoundingClientRect()
            const targetY = rect ? rect.top + rect.height * 0.5 : h * 0.42
            const targetX0 = rect ? rect.left + rect.width * 0.08 : w * 0.18
            const targetX1 = rect ? rect.right - rect.width * 0.08 : w * 0.82

            const streakX = origin.x + (w * 0.5 - origin.x) * leave
            const streakY = origin.y + (h * 0.48 - origin.y) * leave
            const midX0 = streakX - 40
            const midX1 = streakX + 40 + flatten * Math.min(w * 0.28, 280)
            const yFlat = streakY + (targetY - streakY) * flatten
            const x0 = midX0 + (targetX0 - midX0) * slide
            const x1 = midX1 + (targetX1 - midX1) * slide
            const y = yFlat + (targetY - yFlat) * slide

            drawGlowLine(
              ctx,
              origin.x,
              origin.y,
              streakX,
              streakY,
              2.2,
              alpha * streakFade
            )
            drawGlowLine(ctx, x0, y, x1, y, 2.4, alpha * flatten)
          }
        }
      }

      if (elapsed >= duration) {
        setSkipVisible(false)
        finish()
        return
      }

      frame = window.requestAnimationFrame(tick)
    }

    frame = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(frame)
  }, [finish, visible])

  if (!visible) return null

  return (
    <div
      ref={overlayRef}
      className="pointer-events-none fixed inset-0 z-[80] bg-[#07090c]"
      style={{ opacity: 1 }}
    >
      <div className="absolute inset-0" aria-hidden="true">
        <IntroCanvas
          timeRef={timeRef}
          syncRef={syncRef}
          phone={phone}
          onBoardReady={onBoardReady}
          onCanvasReady={() => setCanvasReady(true)}
        />
        <canvas
          ref={traceRef}
          className="pointer-events-none absolute inset-0"
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-[12%] flex justify-center px-6">
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#f6c56b] sm:text-xs">
            {caption}
            <span className="ml-0.5 inline-block h-3 w-[0.45em] animate-pulse bg-[#f6c56b] align-middle" />
          </p>
        </div>
      </div>

      {skipVisible && (
        <button
          type="button"
          data-intro-skip
          onClick={skip}
          className="pointer-events-auto absolute right-4 top-4 z-10 rounded-md border border-white/20 bg-black/45 px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider text-[#f2efe9] backdrop-blur-sm hover:border-[#f59e0b] hover:text-[#f59e0b] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f59e0b]"
        >
          Skip
        </button>
      )}
    </div>
  )
}
