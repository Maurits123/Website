'use client'

import React, { useEffect } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { AnimatePresence, motion } from 'framer-motion'
import { Cpu, ExternalLink, Github, Radio, X } from 'lucide-react'
import { FEATURED_PROJECTS, SHADER_PRESETS } from '@/data/portfolio'
import { useBench } from './BenchContext'

export default function ProjectDrawer() {
  const { selectedProjectId, setSelectedProjectId, inspectArtifact, openOnBench } = useBench()
  const pathname = usePathname()
  const router = useRouter()

  const project = FEATURED_PROJECTS.find((p) => p.id === selectedProjectId) ?? null

  useEffect(() => {
    if (!project) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedProjectId(null)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [project, setSelectedProjectId])

  return (
    <AnimatePresence>
      {project && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-labelledby="case-study-title"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedProjectId(null)}
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
          />

          {/* Slide-Over Engineering Case Study Sheet */}
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 280 }}
            className="relative z-10 flex h-full w-full max-w-2xl flex-col overflow-y-auto border-l border-[var(--border-hairline)] bg-[var(--surface-primary)] shadow-2xl"
          >
            {/* Top Machined Drawer Header */}
            <div className="sticky top-0 z-20 flex items-center justify-between border-b border-[var(--border-hairline)] bg-[var(--surface-chassis)]/95 px-6 py-4 backdrop-blur-md">
              <div className="flex items-center gap-2.5">
                <span className="rounded bg-bench-orange px-2 py-0.5 font-mono text-[11px] font-semibold uppercase text-white">
                  {project.code}
                </span>
                <span className="font-mono text-xs text-[var(--ink-muted)]">
                  {project.dutLabel}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProjectId(null)}
                className="rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-elevated)] p-1.5 transition-colors hover:border-bench-orange"
                aria-label="Close case study drawer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-7 p-6 sm:p-8">
              {/* Title & Key Metric Strip */}
              <div>
                <div className="font-mono text-xs uppercase tracking-wider text-bench-orange dark:text-bench-amber">
                  {project.category} · {project.period}
                </div>
                <h2
                  id="case-study-title"
                  className="mt-1 font-display text-2xl font-bold tracking-tight sm:text-3xl"
                >
                  {project.title}
                </h2>
                <p className="mt-1.5 text-base text-[var(--ink-secondary)]">
                  {project.subtitle}
                </p>

                <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="paper-card p-3.5">
                    <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">
                      KEY VALIDATION METRIC
                    </div>
                    <div className="mt-1 font-mono text-sm font-bold text-bench-orange dark:text-bench-amber">
                      {project.keyMetric}
                    </div>
                  </div>
                  <div className="paper-card p-3.5">
                    <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">
                      BENCH OSCILLOSCOPE PRESET
                    </div>
                    <div className="mt-1 font-mono text-xs font-semibold">
                      {SHADER_PRESETS[project.shaderMode].title}
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap gap-2.5">
                {project.repoUrl && (
                  <a
                    href={project.repoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="tactile-btn-primary"
                  >
                    <Github className="h-3.5 w-3.5" />
                    <span>Inspect GitHub Repo</span>
                    <ExternalLink className="h-3 w-3 opacity-80" />
                  </a>
                )}
                {project.liveUrl && (
                  <a
                    href={project.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="tactile-btn-secondary"
                  >
                    <Radio className="h-3.5 w-3.5 text-bench-pcb dark:text-bench-cyan" />
                    <span>Launch Live App</span>
                    <ExternalLink className="h-3 w-3 opacity-80" />
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedProjectId(null)
                    if (pathname === '/') {
                      inspectArtifact(project.dut, project.shaderMode)
                    } else {
                      openOnBench(project.dut, project.shaderMode)
                      router.push('/#chapter-projects')
                    }
                  }}
                  className="tactile-btn-secondary"
                >
                  <Cpu className="h-3.5 w-3.5 text-bench-orange dark:text-bench-amber" />
                  <span>Load DUT on Bench</span>
                </button>
              </div>

              {/* Engineering Problem */}
              <section className="paper-card p-5">
                <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-bench-orange dark:text-bench-amber">
                  01 // Problem & Engineering Constraints
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                  {project.problem}
                </p>
              </section>

              {/* System Architecture */}
              <section className="paper-card p-5">
                <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-bench-orange dark:text-bench-amber">
                  02 // Hardware & Software Architecture
                </h3>
                <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                  {project.architecture.map((bullet, idx) => (
                    <li key={idx} className="flex gap-2.5">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-bench-orange dark:bg-bench-amber" />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              </section>

              {/* Validation & Measured Results */}
              <section className="paper-card p-5">
                <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-bench-pcb dark:text-bench-cyan">
                  03 // Verification & Measured Outcomes
                </h3>
                <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                  {project.validationAndResults.map((bullet, idx) => (
                    <li key={idx} className="flex gap-2.5">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-bench-pcb dark:bg-bench-cyan" />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              </section>

              {/* Stack Tags */}
              <div>
                <div className="mb-2 font-mono text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">
                  INSTRUMENTATION & TECH STACK
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {project.tags.map((tag) => (
                    <span key={tag} className="telemetry-pill">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  )
}
