'use client'

import React, { useEffect, useRef, useState } from 'react'
import type { OscilloscopeMode } from '@/data/portfolio'
import { useBench } from '@/components/BenchContext'
import {
  OSCILLOSCOPE_FRAGMENT_SHADER,
  SCOPE_VERTEX_SHADER,
} from './oscilloscopeGlsl'

interface ScopeScreenProps {
  shaderMode: OscilloscopeMode
  isCleanroom: boolean
  reducedMotion: boolean
  fallbackTitle: string
  fallbackDetail: string
}

interface ScopeUniforms {
  uTime: WebGLUniformLocation | null
  uMode: WebGLUniformLocation | null
  uPrevMode: WebGLUniformLocation | null
  uMix: WebGLUniformLocation | null
  uPointer: WebGLUniformLocation | null
  uCleanroom: WebGLUniformLocation | null
  uHandoff: WebGLUniformLocation | null
}

function detectWebGL(): boolean {
  if (typeof window === 'undefined') return true
  try {
    const canvas = document.createElement('canvas')
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'))
  } catch {
    return false
  }
}

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string
): WebGLShader | null {
  const shader = gl.createShader(type)
  if (!shader) return null
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  return shader
}

interface PendingProgram {
  program: WebGLProgram
  vertex: WebGLShader
  fragment: WebGLShader
}

/** Queue compilation and linking without waiting, so the driver can work off the main thread. */
function createProgram(gl: WebGLRenderingContext): PendingProgram | null {
  const vertex = compileShader(gl, gl.VERTEX_SHADER, SCOPE_VERTEX_SHADER)
  const fragment = compileShader(gl, gl.FRAGMENT_SHADER, OSCILLOSCOPE_FRAGMENT_SHADER)
  const program = gl.createProgram()
  if (!vertex || !fragment || !program) {
    if (vertex) gl.deleteShader(vertex)
    if (fragment) gl.deleteShader(fragment)
    if (program) gl.deleteProgram(program)
    return null
  }

  gl.attachShader(program, vertex)
  gl.attachShader(program, fragment)
  gl.linkProgram(program)
  return { program, vertex, fragment }
}

function checkProgram(gl: WebGLRenderingContext, pending: PendingProgram): boolean {
  const { program, vertex, fragment } = pending
  const linked = Boolean(gl.getProgramParameter(program, gl.LINK_STATUS))
  if (!linked) {
    console.error(
      'Scope shader failed',
      gl.isContextLost() ? '(context lost)' : '',
      gl.getShaderInfoLog(vertex) || gl.getShaderInfoLog(fragment) || gl.getProgramInfoLog(program) || ''
    )
  }
  gl.deleteShader(vertex)
  gl.deleteShader(fragment)
  return linked
}

function drawFallback(
  canvas: HTMLCanvasElement,
  mode: OscilloscopeMode,
  pointer: { x: number; y: number },
  cleanroom: boolean
) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const w = canvas.width
  const h = canvas.height
  ctx.fillStyle = cleanroom ? '#07090C' : '#101218'
  ctx.fillRect(0, 0, w, h)

  ctx.strokeStyle = cleanroom ? 'rgba(56,189,248,0.22)' : 'rgba(180,188,196,0.28)'
  ctx.lineWidth = Math.max(1, w / 640)
  for (let i = 0; i <= 10; i++) {
    const x = (i / 10) * w
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.lineTo(x, h)
    ctx.stroke()
  }
  for (let i = 0; i <= 8; i++) {
    const y = (i / 8) * h
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(w, y)
    ctx.stroke()
  }

  ctx.strokeStyle = cleanroom ? '#F59E0B' : '#F5A524'
  ctx.lineWidth = Math.max(1.5, w / 420)
  ctx.beginPath()
  for (let x = 0; x <= w; x += 2) {
    const nx = x / w
    let ny = 0.5
    if (mode === 0) {
      ny = 0.5 + 0.28 * Math.cos(nx * Math.PI * 2)
    } else if (mode === 1) {
      const dx = (nx - 0.52) / 0.06
      ny = 0.22 + 0.55 / (1 + dx * dx)
    } else if (mode === 2) {
      ny = 0.72 - 0.45 * Math.exp(-Math.pow((nx - 0.28) / 0.08, 2))
    } else if (mode === 3) {
      ny = (nx * 14) % 1 > 0.5 ? 0.28 : 0.62
    } else {
      ny = 0.5 + 0.18 * Math.sin(nx * 12) * Math.cos(nx * 7)
    }
    const y = ny * h
    if (x === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.stroke()

  const px = pointer.x * w
  const py = (1 - pointer.y) * h
  ctx.strokeStyle = cleanroom ? 'rgba(56,189,248,0.7)' : 'rgba(217,91,22,0.75)'
  ctx.setLineDash([4, 5])
  ctx.beginPath()
  ctx.moveTo(px, 0)
  ctx.lineTo(px, h)
  ctx.moveTo(0, py)
  ctx.lineTo(w, py)
  ctx.stroke()
  ctx.setLineDash([])
  ctx.fillStyle = ctx.strokeStyle
  ctx.beginPath()
  ctx.arc(px, py, Math.max(3, w / 180), 0, Math.PI * 2)
  ctx.fill()
}

export default function ScopeScreen({
  shaderMode,
  isCleanroom,
  reducedMotion,
  fallbackTitle,
  fallbackDetail,
}: ScopeScreenProps) {
  const { probeRef, updateProbeCoords, scopeHandoffRef } = useBench()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const wrapRef = useRef<HTMLDivElement>(null)
  const [renderer, setRenderer] = useState<'webgl' | 'fallback'>('webgl')

  const modeRef = useRef(shaderMode)
  const cleanroomRef = useRef(isCleanroom)
  const reducedRef = useRef(reducedMotion)
  modeRef.current = shaderMode
  cleanroomRef.current = isCleanroom
  reducedRef.current = reducedMotion

  useEffect(() => {
    if (!detectWebGL()) setRenderer('fallback')
  }, [])

  useEffect(() => {
    if (renderer !== 'webgl') return
    const canvas = canvasRef.current
    const wrap = wrapRef.current
    if (!canvas || !wrap) return

    const contextAttrs: WebGLContextAttributes = {
      alpha: false,
      antialias: false,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    }
    const gl =
      canvas.getContext('webgl2', contextAttrs) ||
      canvas.getContext('webgl', contextAttrs)

    if (!gl || gl.isContextLost()) {
      setRenderer('fallback')
      return
    }

    const parallel = gl.getExtension('KHR_parallel_shader_compile') as
      | { COMPLETION_STATUS_KHR: number }
      | null
    const pending = createProgram(gl)
    if (!pending) {
      setRenderer('fallback')
      return
    }
    const { program } = pending

    const buffer = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 3, -1, -1, 3]),
      gl.STATIC_DRAW
    )

    let uniforms: ScopeUniforms | null = null
    const bindProgram = () => {
      if (uniforms) return true
      if (parallel && !gl.isContextLost() && !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) {
        return false
      }
      if (!checkProgram(gl, pending)) {
        disposed = true
        setRenderer('fallback')
        return false
      }
      const aPosition = gl.getAttribLocation(program, 'aPosition')
      uniforms = {
        uTime: gl.getUniformLocation(program, 'uTime'),
        uMode: gl.getUniformLocation(program, 'uMode'),
        uPrevMode: gl.getUniformLocation(program, 'uPrevMode'),
        uMix: gl.getUniformLocation(program, 'uMix'),
        uPointer: gl.getUniformLocation(program, 'uPointer'),
        uCleanroom: gl.getUniformLocation(program, 'uCleanroom'),
        uHandoff: gl.getUniformLocation(program, 'uHandoff'),
      }
      gl.useProgram(program)
      gl.enableVertexAttribArray(aPosition)
      gl.vertexAttribPointer(aPosition, 2, gl.FLOAT, false, 0, 0)
      return true
    }

    let currentMode = modeRef.current
    let prevMode = currentMode
    let mix = 1
    let cleanroom = cleanroomRef.current ? 1 : 0
    let pointerX = probeRef.current.x
    let pointerY = probeRef.current.y
    let time = 0
    let lastNow = performance.now()
    let raf = 0
    let running = false
    let visible = true
    let disposed = false

    const resize = () => {
      const rect = wrap.getBoundingClientRect()
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      const width = Math.max(1, Math.round(rect.width * dpr))
      const height = Math.max(1, Math.round(rect.height * dpr))
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width
        canvas.height = height
      }
      gl.viewport(0, 0, canvas.width, canvas.height)
    }

    const draw = (now: number) => {
      if (disposed || !bindProgram() || !uniforms) return
      const dt = Math.min(0.05, Math.max(0, (now - lastNow) / 1000))
      lastNow = now

      if (modeRef.current !== currentMode) {
        prevMode = currentMode
        currentMode = modeRef.current
        mix = 0
      }

      if (!reducedRef.current) {
        time += dt
      }

      mix = Math.min(1, mix + dt * 3.8)
      cleanroom += ((cleanroomRef.current ? 1 : 0) - cleanroom) * Math.min(1, dt * 5)
      const pointerLerp = Math.min(1, dt * 12)
      pointerX += (probeRef.current.x - pointerX) * pointerLerp
      pointerY += (probeRef.current.y - pointerY) * pointerLerp

      gl.useProgram(program)
      gl.uniform1f(uniforms.uTime, time)
      gl.uniform1f(uniforms.uMode, currentMode)
      gl.uniform1f(uniforms.uPrevMode, prevMode)
      gl.uniform1f(uniforms.uMix, mix)
      gl.uniform2f(uniforms.uPointer, pointerX, pointerY)
      gl.uniform1f(uniforms.uCleanroom, cleanroom)
      gl.uniform1f(uniforms.uHandoff, scopeHandoffRef.current)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }

    const loop = (now: number) => {
      if (!running || disposed) return
      draw(now)
      raf = window.requestAnimationFrame(loop)
    }

    const start = () => {
      if (running || disposed || !visible || document.hidden) return
      running = true
      lastNow = performance.now()
      raf = window.requestAnimationFrame(loop)
    }

    const stop = () => {
      running = false
      if (raf) {
        window.cancelAnimationFrame(raf)
        raf = 0
      }
    }

    const onVisibility = () => {
      if (document.hidden) stop()
      else start()
    }

    resize()
    draw(performance.now())

    const resizeObserver = new ResizeObserver(() => {
      resize()
      if (!running) draw(performance.now())
    })
    resizeObserver.observe(wrap)

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        visible = entries.some((entry) => entry.isIntersecting)
        if (visible) start()
        else stop()
      },
      { threshold: 0.01 }
    )
    intersectionObserver.observe(wrap)

    document.addEventListener('visibilitychange', onVisibility)
    start()

    return () => {
      disposed = true
      stop()
      resizeObserver.disconnect()
      intersectionObserver.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
      gl.deleteBuffer(buffer)
      const release = () => {
        if (gl.isContextLost()) return
        // Deleting a program mid-compile can corrupt later WebGL handles.
        if (!uniforms && parallel && !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) {
          window.setTimeout(release, 50)
          return
        }
        if (!uniforms) {
          gl.deleteShader(pending.vertex)
          gl.deleteShader(pending.fragment)
        }
        gl.deleteProgram(program)
      }
      release()
      // Strict Mode remounts reuse this canvas; losing the context here
      // would make the second mount compile against a dead context.
      if (!canvas.isConnected) {
        const lose = gl.getExtension('WEBGL_lose_context')
        lose?.loseContext()
      }
    }
  }, [probeRef, renderer, scopeHandoffRef])

  useEffect(() => {
    if (renderer !== 'fallback') return
    const canvas = canvasRef.current
    const wrap = wrapRef.current
    if (!canvas || !wrap) return

    const paint = () => {
      const rect = wrap.getBoundingClientRect()
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      canvas.width = Math.max(1, Math.round(rect.width * dpr))
      canvas.height = Math.max(1, Math.round(rect.height * dpr))
      drawFallback(canvas, modeRef.current, probeRef.current, cleanroomRef.current)
    }

    paint()
    const resizeObserver = new ResizeObserver(paint)
    resizeObserver.observe(wrap)
    const timer = window.setInterval(paint, reducedMotion ? 400 : 80)
    return () => {
      resizeObserver.disconnect()
      window.clearInterval(timer)
    }
  }, [probeRef, reducedMotion, shaderMode, isCleanroom, renderer])

  const probeFromEvent = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    if (rect.width === 0 || rect.height === 0) return
    const x = (clientX - rect.left) / rect.width
    const y = (clientY - rect.top) / rect.height
    updateProbeCoords(x, 1 - y)
  }

  const nudgeProbe = (dx: number, dy: number) => {
    updateProbeCoords(probeRef.current.x + dx, probeRef.current.y + dy)
  }

  return (
    <div ref={wrapRef} className="relative h-full w-full">
      <canvas
        key={renderer}
        ref={canvasRef}
        tabIndex={0}
        role="img"
        aria-label="Oscilloscope screen. Move the pointer or use arrow keys to probe the signal."
        className="scope-screen-canvas block h-full w-full cursor-crosshair outline-none"
        onPointerMove={(e) => probeFromEvent(e.clientX, e.clientY)}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          probeFromEvent(e.clientX, e.clientY)
        }}
        onKeyDown={(e) => {
          const step = e.shiftKey ? 0.08 : 0.03
          if (e.key === 'ArrowLeft') {
            e.preventDefault()
            nudgeProbe(-step, 0)
          } else if (e.key === 'ArrowRight') {
            e.preventDefault()
            nudgeProbe(step, 0)
          } else if (e.key === 'ArrowUp') {
            e.preventDefault()
            nudgeProbe(0, step)
          } else if (e.key === 'ArrowDown') {
            e.preventDefault()
            nudgeProbe(0, -step)
          }
        }}
      />
      {renderer === 'fallback' && (
        <div className="pointer-events-none absolute inset-x-3 bottom-3 rounded bg-black/55 px-2 py-1 font-mono text-[10px] text-amber-200">
          {fallbackTitle} · {fallbackDetail}
        </div>
      )}
    </div>
  )
}
