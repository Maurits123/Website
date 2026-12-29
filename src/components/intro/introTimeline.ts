export const PCB_GLB_PATH = '/models/business-card-pcb.glb'
export const BOARD_SCALE = 16.8
export const INTRO_CAPTION = 'MAURITS DEMAN // BENCH REV 2026.4'

export const DESKTOP_DURATION = 4.0
export const PHONE_DURATION = 2.5

export const ANTENNA = {
  halfW: 0.04155 * BOARD_SCALE,
  halfD: 0.02575 * BOARD_SCALE,
  y: 0.00092 * BOARD_SCALE,
  radius: 0.0032 * BOARD_SCALE,
}

export const IC_LOCAL = {
  x: 0.033216 * BOARD_SCALE,
  y: 0.00155 * BOARD_SCALE,
  z: 0.018033 * BOARD_SCALE,
}

export function introDuration(phone: boolean): number {
  return phone ? PHONE_DURATION : DESKTOP_DURATION
}

/** Map wall-clock intro time onto the 4.0 s desktop storyboard. */
export function storyTime(elapsed: number, phone: boolean): number {
  if (!phone) return elapsed
  return elapsed * (DESKTOP_DURATION / PHONE_DURATION)
}

export function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v))
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0))
  return t * t * (3 - 2 * t)
}

export function easeOutCubic(t: number): number {
  const u = 1 - clamp01(t)
  return 1 - u * u * u
}

export function detectWebGL(): boolean {
  if (typeof window === 'undefined') return false
  try {
    const canvas = document.createElement('canvas')
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'))
  } catch {
    return false
  }
}

export function isPhoneViewport(): boolean {
  if (typeof window === 'undefined') return false
  return window.matchMedia('(max-width: 767px)').matches
}
