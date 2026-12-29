'use client'

import React, { useCallback, useEffect, useRef, useState } from 'react'
import dynamic from 'next/dynamic'
import { animate } from 'framer-motion'
import { useBench } from '@/components/BenchContext'
import { detectWebGL, isPhoneViewport } from './introTimeline'
import {
  clearIntroCover,
  hasSeenIntro,
  introOverride,
  markIntroSeen,
  prefersReducedMotion,
} from './introSession'

const PowerOnIntro = dynamic(() => import('./PowerOnIntro'), { ssr: false })

class IntroBoundary extends React.Component<
  { onError: () => void; children: React.ReactNode },
  { failed: boolean }
> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch() {
    this.props.onError()
  }

  render() {
    return this.state.failed ? null : this.props.children
  }
}

function fadeInPage() {
  const main = document.querySelector('main')
  if (main) animate(main, { opacity: [0, 1] }, { duration: 0.35, ease: 'easeOut' })
}

function staggerPageContent() {
  const root = document.querySelector('[data-intro-stagger]') ?? document.querySelector('main > *')
  if (!root) return
  const candidates = Array.from(root.children)
  if (root.hasAttribute('data-intro-stagger') && root.nextElementSibling) {
    candidates.push(root.nextElementSibling)
  }
  const items = candidates
    .filter((el): el is HTMLElement => el instanceof HTMLElement)
    .filter((el) => el.getBoundingClientRect().top < window.innerHeight)
    .slice(0, 7)
  items.forEach((el, i) => {
    animate(
      el,
      { opacity: [0, 1], y: [14, 0] },
      { duration: 0.55, delay: 0.08 + i * 0.07, ease: 'easeOut' }
    )
  })
}

export default function IntroHost() {
  const {
    introRun,
    setIntroAvailable,
    inspectArtifact,
    scopeHandoffRef,
  } = useBench()
  const [session, setSession] = useState<{ id: number; phone: boolean } | null>(null)
  const startedRef = useRef(false)
  const lastRunRef = useRef(0)
  const watchdogRef = useRef<number | null>(null)

  const clearWatchdog = useCallback(() => {
    if (watchdogRef.current != null) window.clearTimeout(watchdogRef.current)
    watchdogRef.current = null
  }, [])

  const finish = useCallback(
    (played: boolean) => {
      clearWatchdog()
      clearIntroCover()
      scopeHandoffRef.current = 0
      setSession(null)
      if (!played) fadeInPage()
    },
    [clearWatchdog, scopeHandoffRef]
  )

  const start = useCallback(
    (id: number) => {
      const onHome = window.location.pathname === '/'
      if (onHome) {
        inspectArtifact('business-card-pcb', 1)
        scopeHandoffRef.current = 1
      }
      markIntroSeen()
      setSession({ id, phone: isPhoneViewport() })
      clearWatchdog()
      // Covers a stalled intro chunk; PowerOnIntro owns the GLB timeout.
      watchdogRef.current = window.setTimeout(() => finish(false), 5000)
    },
    [clearWatchdog, finish, inspectArtifact, scopeHandoffRef]
  )

  useEffect(() => {
    if (startedRef.current) return
    startedRef.current = true

    const available = !prefersReducedMotion() && detectWebGL()
    setIntroAvailable(available)

    const override = introOverride()
    const wanted = override === 'force' || (override === null && !hasSeenIntro())
    if (!wanted) {
      clearIntroCover()
      return
    }
    if (!available) {
      clearIntroCover()
      markIntroSeen()
      fadeInPage()
      return
    }
    start(0)
  }, [setIntroAvailable, start])

  useEffect(() => {
    if (introRun === lastRunRef.current) return
    lastRunRef.current = introRun
    window.scrollTo({ top: 0, behavior: 'instant' })
    start(introRun)
  }, [introRun, start])

  const onMounted = useCallback(() => {
    clearWatchdog()
    clearIntroCover()
  }, [clearWatchdog])

  const onHandoff = useCallback(() => {
    if (window.location.pathname === '/') inspectArtifact('business-card-pcb', 1)
    staggerPageContent()
  }, [inspectArtifact])

  const onProgress = useCallback(
    (hold: number) => {
      if (window.location.pathname === '/') scopeHandoffRef.current = hold
    },
    [scopeHandoffRef]
  )

  const onFailed = useCallback(() => finish(false), [finish])

  if (!session) return null

  return (
    <IntroBoundary key={session.id} onError={onFailed}>
      <PowerOnIntro
        phone={session.phone}
        onMounted={onMounted}
        onHandoff={onHandoff}
        onScopeHold={onProgress}
        onFinished={finish}
      />
    </IntroBoundary>
  )
}
