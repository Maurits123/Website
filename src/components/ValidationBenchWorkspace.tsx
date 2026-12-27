'use client'

import React, { useEffect } from 'react'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import {
  ArrowUpRight,
  Award,
  BookOpen,
  Cpu,
  ExternalLink,
  FileText,
  Github,
  GraduationCap,
  Layers,
  Radio,
  Sliders,
} from 'lucide-react'
import {
  BENCH_CHAPTERS,
  COURSEWORK_LABS,
  ChapterId,
  EDUCATION,
  EXPERIENCE,
  FEATURED_PROJECTS,
  LEADERSHIP,
  PROFILE,
} from '@/data/portfolio'
import type { ParsedThesis } from '@/lib/thesis'
import { useBench } from './BenchContext'
import ThesisReader from './ThesisReader'
import ContactBenchForm from './ContactBenchForm'

const ValidationBenchStage = dynamic(
  () => import('./bench3d/ValidationBenchStage'),
  {
    ssr: false,
    loading: () => (
      <div className="instrument-panel flex h-full min-h-[460px] flex-col items-center justify-center p-8 text-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-bench-orange border-t-transparent" />
        <p className="mt-4 font-mono text-xs uppercase tracking-wider text-[var(--ink-secondary)]">
          Initializing 3D Validation Console & GLSL Oscilloscope...
        </p>
        <p className="mt-1 font-mono text-[11px] text-[var(--ink-muted)]">
          Calibrating DDR5 Eye · 13.56 MHz S11 · KiCad BusinessCardPCB
        </p>
      </div>
    ),
  }
)

export default function ValidationBenchWorkspace({
  thesis,
}: {
  thesis: ParsedThesis
}) {
  const {
    activeDut,
    setActiveChapterFromScroll,
    navigateToChapter,
    inspectArtifact,
    setSelectedProjectId,
    setIsResumeOpen,
  } = useBench()

  // Synchronize left editorial scroll position -> 3D Rotary Encoder + DUT + GLSL Shader
  useEffect(() => {
    const chapterIds: ChapterId[] = BENCH_CHAPTERS.map((c) => c.id)
    const elements = chapterIds
      .map((id) => document.getElementById(`chapter-${id}`))
      .filter((el): el is HTMLElement => Boolean(el))

    if (elements.length === 0) return

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)
        if (visible.length > 0) {
          const rawId = visible[0].target.id.replace('chapter-', '') as ChapterId
          setActiveChapterFromScroll(rawId)
        }
      },
      {
        rootMargin: '-18% 0px -52% 0px',
        threshold: [0.1, 0.25, 0.5],
      }
    )

    elements.forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [setActiveChapterFromScroll])

  return (
    <div className="mx-auto max-w-[1520px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        {/* ================================================================
            MOBILE / TABLET TOP 3D CONSOLE PREVIEW (Sticky on Desktop Right)
           ================================================================ */}
        <div className="order-1 lg:order-2 lg:sticky lg:top-[5.0rem] lg:col-span-6 lg:h-[calc(100vh-6.25rem)]">
          <ValidationBenchStage />
        </div>

        {/* ================================================================
            LEFT EDITORIAL & ENGINEERING SPECIFICATION STREAM
           ================================================================ */}
        <div className="order-2 space-y-20 lg:order-1 lg:col-span-6 lg:pr-2">
          {/* --------------------------------------------------------------
              CHAPTER 01 // PROFILE & HERO STAGE
             -------------------------------------------------------------- */}
          <section id="chapter-profile" className="scroll-mt-24 space-y-6 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-md border border-bench-orange/40 bg-bench-orange/10 px-2.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-bench-orange dark:border-bench-amber/40 dark:bg-bench-amber/15 dark:text-bench-amber">
                <span className="h-1.5 w-1.5 rounded-full bg-current" />
                01 // VALIDATION BENCH
              </span>
              <span className="telemetry-pill text-[var(--ink-secondary)]">
                {PROFILE.location} · {PROFILE.citizenshipAndLanguages}
              </span>
            </div>

            <div className="space-y-3">
              <h1 className="font-display text-4xl font-bold tracking-tight sm:text-5xl xl:text-[3.35rem] xl:leading-[1.06]">
                {PROFILE.name}
              </h1>
              <p className="font-display text-lg font-semibold text-bench-orange dark:text-bench-amber sm:text-xl">
                {PROFILE.role}
              </p>
              <p className="font-mono text-xs uppercase tracking-wider text-[var(--ink-secondary)] sm:text-sm">
                {PROFILE.academicHeadline}
              </p>
            </div>

            <p className="text-base leading-relaxed text-[var(--ink-secondary)] sm:text-[17px]">
              {PROFILE.heroSummary}
            </p>

            {/* Primary Tactile Actions */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => navigateToChapter('projects')}
                className="tactile-btn-primary"
              >
                <Layers className="h-3.5 w-3.5" />
                <span>Explore Hardware & Systems</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  inspectArtifact('business-card-pcb', 1)
                }}
                className="tactile-btn-secondary"
              >
                <Cpu className="h-3.5 w-3.5 text-bench-orange dark:text-bench-amber" />
                <span>Mount Real KiCad NFC PCB</span>
              </button>
              <button
                type="button"
                onClick={() => navigateToChapter('thesis')}
                className="tactile-btn-secondary"
              >
                <BookOpen className="h-3.5 w-3.5" />
                <span>Read Dune Thesis</span>
              </button>
              <button
                type="button"
                onClick={() => setIsResumeOpen(true)}
                className="tactile-btn-secondary"
              >
                <FileText className="h-3.5 w-3.5" />
                <span>Resume PDF</span>
              </button>
            </div>

            {/* 4 Calibrated Telemetry Metric Cards */}
            <div className="grid grid-cols-2 gap-3 pt-2 sm:grid-cols-4">
              {PROFILE.heroMetrics.map((m) => (
                <div key={m.label} className="instrument-panel p-3.5">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">
                    {m.label}
                  </div>
                  <div className="mt-1 font-mono text-2xl font-bold tracking-tight text-bench-orange dark:text-bench-amber">
                    {m.value}
                  </div>
                  <div className="mt-0.5 text-xs leading-snug text-[var(--ink-secondary)]">
                    {m.detail}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* --------------------------------------------------------------
              CHAPTER 02 // EXPERIENCE, EDUCATION & INSTRUMENTATION
             -------------------------------------------------------------- */}
          <section id="chapter-experience" className="scroll-mt-24 space-y-8">
            <div className="border-b border-[var(--border-hairline)] pb-3">
              <div className="font-mono text-xs font-semibold uppercase tracking-wider text-bench-orange dark:text-bench-amber">
                02 // SILICON, ATE & FAB EXPERIENCE
              </div>
              <h2 className="mt-1 font-display text-2xl font-bold tracking-tight sm:text-3xl">
                Engineering Career & UT Austin Honors
              </h2>
            </div>

            {/* Experience Cards */}
            <div className="space-y-4">
              {EXPERIENCE.map((exp) => (
                <article
                  key={exp.id}
                  onClick={() => inspectArtifact(exp.dut, exp.shaderMode)}
                  className="paper-card group cursor-pointer p-5 transition-all hover:border-bench-orange"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-lg font-bold">
                          {exp.company}
                        </h3>
                        {exp.statusBadge && (
                          <span className="rounded bg-bench-pcb/15 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-bench-pcb dark:bg-bench-cyan/15 dark:text-bench-cyan">
                            {exp.statusBadge}
                          </span>
                        )}
                        <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">
                          {`// ${exp.domainTag}`}
                        </span>
                      </div>
                      <p className="mt-0.5 font-medium text-bench-orange dark:text-bench-amber">
                        {exp.role}
                      </p>
                    </div>
                    <div className="text-right font-mono text-xs text-[var(--ink-muted)]">
                      <div>{exp.period}</div>
                      <div>{exp.location}</div>
                    </div>
                  </div>

                  <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)]">
                    {exp.summary}
                  </p>

                  <ul className="mt-3 space-y-1.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                    {exp.highlights.map((h, i) => (
                      <li key={i} className="flex gap-2.5">
                        <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-bench-orange dark:bg-bench-amber" />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-3">
                    <div className="flex flex-wrap gap-1.5">
                      {exp.instrumentsAndStack.map((item) => (
                        <span key={item} className="telemetry-pill">
                          {item}
                        </span>
                      ))}
                    </div>
                    <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--ink-muted)] group-hover:text-bench-orange">
                      Probe Signal →
                    </span>
                  </div>
                </article>
              ))}
            </div>

            {/* UT Austin Education */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-[var(--ink-secondary)]">
                <GraduationCap className="h-4 w-4 text-bench-orange dark:text-bench-amber" />
                <span>Education — The University of Texas at Austin</span>
              </div>

              <div className="grid grid-cols-1 gap-3">
                {EDUCATION.map((edu) => (
                  <div key={edu.id} className="instrument-panel p-5">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h3 className="font-display text-base font-bold sm:text-lg">
                          {edu.degree}
                        </h3>
                        <p className="text-sm font-medium text-bench-orange dark:text-bench-amber">
                          {edu.track}
                        </p>
                      </div>
                      <div className="text-right font-mono text-xs">
                        <div className="font-bold">GPA {edu.gpa}</div>
                        <div className="text-[var(--ink-muted)]">{edu.period}</div>
                      </div>
                    </div>

                    <p className="mt-2.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                      {edu.details[0]}
                    </p>

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {edu.honors.map((honor) => (
                        <span
                          key={honor}
                          className="inline-flex items-center gap-1 rounded-md border border-bench-orange/30 bg-bench-orange/10 px-2.5 py-1 font-mono text-[11px] font-medium text-bench-orange dark:border-bench-amber/30 dark:bg-bench-amber/10 dark:text-bench-amber"
                        >
                          <Award className="h-3 w-3" />
                          {honor}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Skills & Instrumentation Matrix */}
            <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-3">
              {PROFILE.skillGroups.map((group) => (
                <div key={group.category} className="paper-card p-4">
                  <h3 className="font-mono text-[11px] font-bold uppercase tracking-wider text-bench-orange dark:text-bench-amber">
                    {group.category}
                  </h3>
                  <ul className="mt-2.5 space-y-1.5 font-mono text-xs text-[var(--ink-secondary)]">
                    {group.items.map((skill) => (
                      <li key={skill} className="flex items-center gap-1.5">
                        <span className="h-1 w-1 rounded-full bg-bench-orange dark:bg-bench-amber" />
                        <span>{skill}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            {/* Leadership & Venture Strip */}
            <div className="paper-card p-5">
              <div className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--ink-secondary)]">
                Leadership & Community Architecture
              </div>
              <div className="mt-3 divide-y divide-[var(--border-hairline)]">
                {LEADERSHIP.map((lead) => (
                  <div key={lead.organization} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="font-display text-sm font-bold">
                        {lead.organization} —{' '}
                        <span className="text-bench-orange dark:text-bench-amber">
                          {lead.role}
                        </span>
                      </span>
                      <span className="font-mono text-[11px] text-[var(--ink-muted)]">
                        {lead.period}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                      {lead.highlights.join(' ')}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* --------------------------------------------------------------
              CHAPTER 03 // FEATURED PROJECTS, CASE STUDIES & LABS
             -------------------------------------------------------------- */}
          <section id="chapter-projects" className="scroll-mt-24 space-y-8">
            <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[var(--border-hairline)] pb-3">
              <div>
                <div className="font-mono text-xs font-semibold uppercase tracking-wider text-bench-orange dark:text-bench-amber">
                  03 // HARDWARE, OS & FULL-STACK ARTIFACTS
                </div>
                <h2 className="mt-1 font-display text-2xl font-bold tracking-tight sm:text-3xl">
                  Featured Projects & DUT Cartridges
                </h2>
              </div>
              <Link
                href="/projects"
                className="font-mono text-xs uppercase tracking-wider text-bench-orange hover:underline dark:text-bench-amber"
              >
                Full Catalog View →
              </Link>
            </div>

            <div className="space-y-4">
              {FEATURED_PROJECTS.map((project) => {
                const isMounted = activeDut === project.dut
                return (
                  <article
                    key={project.id}
                    onMouseEnter={() => inspectArtifact(project.dut, project.shaderMode)}
                    className={`paper-card p-5 transition-all ${
                      isMounted
                        ? 'border-bench-orange ring-1 ring-bench-orange/30 dark:border-bench-amber dark:ring-bench-amber/30'
                        : 'hover:border-bench-orange/60'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-bench-graphite px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-white dark:bg-bench-amber dark:text-bench-obsidian">
                          {project.code}
                        </span>
                        <span className="font-mono text-[11px] text-[var(--ink-muted)]">
                          {project.category} · {project.period}
                        </span>
                      </div>

                      <span className="rounded-md border border-bench-pcb/30 bg-bench-pcb/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-bench-pcb dark:border-bench-cyan/30 dark:bg-bench-cyan/10 dark:text-bench-cyan">
                        {project.keyMetric}
                      </span>
                    </div>

                    <h3 className="mt-2.5 font-display text-xl font-bold tracking-tight">
                      {project.title}
                    </h3>
                    <p className="text-sm font-medium text-[var(--ink-secondary)]">
                      {project.subtitle}
                    </p>

                    <p className="mt-2.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                      {project.summary}
                    </p>

                    <div className="mt-3.5 flex flex-wrap gap-1.5">
                      {project.tags.map((tag) => (
                        <span key={tag} className="telemetry-pill">
                          {tag}
                        </span>
                      ))}
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-3.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            inspectArtifact(project.dut, project.shaderMode)
                            setSelectedProjectId(project.id)
                          }}
                          className="tactile-btn-primary py-1.5 px-3 text-[11px]"
                        >
                          <Sliders className="h-3.5 w-3.5" />
                          <span>Open Case Study</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => inspectArtifact(project.dut, project.shaderMode)}
                          className="tactile-btn-secondary py-1.5 px-3 text-[11px]"
                        >
                          <Cpu className="h-3.5 w-3.5 text-bench-orange dark:text-bench-amber" />
                          <span>{isMounted ? 'Mounted in Chuck' : 'Mount 3D DUT'}</span>
                        </button>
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
                            <span>Live Demo</span>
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
                            <span>GitHub</span>
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>

            {/* Compact Selected Engineering Coursework & Labs */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between">
                <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--ink-secondary)]">
                  Selected UT ECE Engineering Coursework & Labs
                </h3>
                <span className="font-mono text-[10px] uppercase text-[var(--ink-muted)]">
                  BARE-METAL · RF · VLSI · ISA
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {COURSEWORK_LABS.map((lab) => (
                  <div key={lab.code} className="instrument-panel p-4">
                    <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-bench-orange dark:text-bench-amber">
                      {lab.code} · {lab.platform}
                    </div>
                    <h4 className="mt-1 font-display text-sm font-bold">
                      {lab.title}
                    </h4>
                    <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                      {lab.summary}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-1">
                      {lab.FocusAreas.map((fa) => (
                        <span
                          key={fa}
                          className="rounded border border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-2 py-0.5 font-mono text-[10px]"
                        >
                          {fa}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* --------------------------------------------------------------
              CHAPTER 04 // PLAN II HONORS THESIS READER (DUNE)
             -------------------------------------------------------------- */}
          <section id="chapter-thesis" className="scroll-mt-24 space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-2 border-b border-[var(--border-hairline)] pb-3">
              <div>
                <div className="font-mono text-xs font-semibold uppercase tracking-wider text-bench-orange dark:text-bench-amber">
                  04 // HUMANITIES & POSTCOLONIAL SCHOLARSHIP
                </div>
                <h2 className="mt-1 font-display text-2xl font-bold tracking-tight sm:text-3xl">
                  Plan II Honors Monograph Reader
                </h2>
              </div>
              <Link
                href="/thesis"
                className="font-mono text-xs uppercase tracking-wider text-bench-orange hover:underline dark:text-bench-amber"
              >
                Dedicated Reader Route →
              </Link>
            </div>

            <ThesisReader thesis={thesis} />
          </section>

          {/* --------------------------------------------------------------
              CHAPTER 05 // CONTACT, FORMSPREE & RESUME DOCK
             -------------------------------------------------------------- */}
          <section id="chapter-contact" className="scroll-mt-24 space-y-5 pb-12">
            <div className="border-b border-[var(--border-hairline)] pb-3">
              <div className="font-mono text-xs font-semibold uppercase tracking-wider text-bench-orange dark:text-bench-amber">
                05 // TRANSMISSION & DISPATCH
              </div>
              <h2 className="mt-1 font-display text-2xl font-bold tracking-tight sm:text-3xl">
                Contact & Curriculum Vitae
              </h2>
            </div>

            <ContactBenchForm />
          </section>
        </div>
      </div>
    </div>
  )
}
