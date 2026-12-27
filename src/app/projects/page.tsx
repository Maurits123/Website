'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import {
  ArrowLeft,
  ArrowUpRight,
  Cpu,
  ExternalLink,
  Github,
  Radio,
  Sliders,
} from 'lucide-react'
import { COURSEWORK_LABS, FEATURED_PROJECTS } from '@/data/portfolio'
import { useBench } from '@/components/BenchContext'

export default function ProjectsPage() {
  const { setSelectedProjectId, inspectArtifact } = useBench()
  const [filter, setFilter] = useState<string>('All')

  const categories = [
    'All',
    ...Array.from(new Set(FEATURED_PROJECTS.map((p) => p.category))),
  ]

  const filtered =
    filter === 'All'
      ? FEATURED_PROJECTS
      : FEATURED_PROJECTS.filter((p) => p.category === filter)

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-hairline)] pb-6">
        <div>
          <Link
            href="/#chapter-projects"
            className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider text-bench-orange hover:underline dark:text-bench-amber"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Return to 3D Validation Bench</span>
          </Link>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-4xl">
            Projects, Hardware Cartridges & ECE Labs
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[var(--ink-secondary)] sm:text-base">
            Every featured repository is verified against live source code and hardware design files—spanning Wayland Linux appliances, 13.56 MHz KiCad RF PCBs, MEMS acoustic DSP, and full-stack web applications.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilter(cat)}
              className={`rounded-lg border px-3 py-1.5 font-mono text-xs transition-all ${
                filter === cat
                  ? 'border-bench-orange bg-bench-orange text-white dark:border-bench-amber dark:bg-bench-amber dark:text-bench-obsidian font-semibold'
                  : 'border-[var(--border-hairline)] bg-[var(--surface-elevated)] text-[var(--ink-secondary)] hover:border-bench-orange/60'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {filtered.map((project) => (
          <article key={project.id} className="paper-card flex flex-col justify-between p-6">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded bg-bench-graphite px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-white dark:bg-bench-amber dark:text-bench-obsidian">
                  {project.code} · {project.category}
                </span>
                <span className="font-mono text-xs text-bench-pcb dark:text-bench-cyan">
                  {project.keyMetric}
                </span>
              </div>

              <h2 className="mt-3 font-display text-2xl font-bold tracking-tight">
                {project.title}
              </h2>
              <p className="mt-0.5 text-sm font-medium text-bench-orange dark:text-bench-amber">
                {project.subtitle}
              </p>
              <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)]">
                {project.summary}
              </p>

              <div className="mt-4 flex flex-wrap gap-1.5">
                {project.tags.map((tag) => (
                  <span key={tag} className="telemetry-pill">
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-hairline)] pt-4">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    inspectArtifact(project.dut, project.shaderMode)
                    setSelectedProjectId(project.id)
                  }}
                  className="tactile-btn-primary py-1.5 px-3 text-[11px]"
                >
                  <Sliders className="h-3.5 w-3.5" />
                  <span>Case Study Specs</span>
                </button>
                <Link
                  href="/#chapter-projects"
                  onClick={() => inspectArtifact(project.dut, project.shaderMode)}
                  className="tactile-btn-secondary py-1.5 px-3 text-[11px]"
                >
                  <Cpu className="h-3.5 w-3.5" />
                  <span>3D Bench</span>
                </Link>
              </div>

              <div className="flex items-center gap-3 font-mono text-xs">
                {project.liveUrl && (
                  <a
                    href={project.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-bench-pcb hover:underline dark:text-bench-cyan"
                  >
                    <Radio className="h-3.5 w-3.5" />
                    <span>Live</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
                {project.repoUrl && (
                  <a
                    href={project.repoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold hover:text-bench-orange"
                  >
                    <Github className="h-3.5 w-3.5" />
                    <span>Source</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </div>
          </article>
        ))}
      </div>

      <section className="mt-14 space-y-4">
        <div className="border-b border-[var(--border-hairline)] pb-3">
          <div className="font-mono text-xs font-semibold uppercase tracking-wider text-bench-orange dark:text-bench-amber">
            UT AUSTIN ECE // LABORATORY ARCHIVE
          </div>
          <h2 className="mt-1 font-display text-2xl font-bold">
            Selected Engineering Coursework & Labs
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {COURSEWORK_LABS.map((lab) => (
            <div key={lab.code} className="instrument-panel p-5">
              <div className="font-mono text-xs font-semibold text-bench-orange dark:text-bench-amber">
                {lab.code} · {lab.platform}
              </div>
              <h3 className="mt-1 font-display text-lg font-bold">{lab.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
                {lab.summary}
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {lab.FocusAreas.map((area) => (
                  <span key={area} className="telemetry-pill">
                    {area}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
