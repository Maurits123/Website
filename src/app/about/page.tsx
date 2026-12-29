import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowLeft, Award, GraduationCap } from 'lucide-react'
import { EDUCATION, EXPERIENCE, LEADERSHIP, PROFILE } from '@/data/portfolio'

export const metadata: Metadata = {
  title: 'Experience & Education',
  description:
    'Maurits Deman — Memory Validation Engineer at AMD, formerly Mixed-Signal SoC ATE Test Engineer at NXP Semiconductors and Semiconductor Engineering Intern at Samsung Austin Semiconductor, and UT Austin MSE ECE + BS ECE / BA Plan II Honors.',
}

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-[var(--border-hairline)] pb-6">
        <Link
          href="/#chapter-experience"
          className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider text-bench-orange hover:underline dark:text-bench-amber"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Return to Validation Bench</span>
        </Link>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-4xl">
          {PROFILE.name} — Engineering & Academic Dossier
        </h1>
        <p className="mt-2 text-base text-[var(--ink-secondary)]">
          {PROFILE.heroSummary}
        </p>
      </div>

      <section className="mt-10 space-y-5">
        <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-bench-orange dark:text-bench-amber">
          Silicon, ATE & Fab Engineering Experience
        </h2>
        {EXPERIENCE.map((exp) => (
          <article key={exp.id} className="paper-card p-6">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="font-display text-xl font-bold">{exp.company}</h3>
                <p className="font-medium text-bench-orange dark:text-bench-amber">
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
            <ul className="mt-3 space-y-1.5 text-sm text-[var(--ink-secondary)]">
              {exp.highlights.map((item, i) => (
                <li key={i} className="flex gap-2">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-bench-orange dark:bg-bench-amber" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </article>
        ))}
      </section>

      <section className="mt-10 space-y-4">
        <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-bench-orange dark:text-bench-amber">
          <GraduationCap className="h-4 w-4" />
          <span>The University of Texas at Austin</span>
        </div>
        {EDUCATION.map((edu) => (
          <div key={edu.id} className="instrument-panel p-6">
            <div className="flex flex-wrap justify-between gap-2">
              <div>
                <h3 className="font-display text-lg font-bold">{edu.degree}</h3>
                <p className="text-sm font-medium text-bench-orange dark:text-bench-amber">
                  {edu.track}
                </p>
              </div>
              <div className="text-right font-mono text-xs">
                <div className="font-bold">GPA {edu.gpa}</div>
                <div className="text-[var(--ink-muted)]">{edu.period}</div>
              </div>
            </div>
            <ul className="mt-3 space-y-1.5 text-sm text-[var(--ink-secondary)]">
              {edu.details.map((d, i) => (
                <li key={i}>{d}</li>
              ))}
            </ul>
            <div className="mt-3 flex flex-wrap gap-2">
              {edu.honors.map((h) => (
                <span
                  key={h}
                  className="inline-flex items-center gap-1 rounded border border-bench-orange/30 bg-bench-orange/10 px-2.5 py-1 font-mono text-xs text-bench-orange dark:border-bench-amber/30 dark:bg-bench-amber/10 dark:text-bench-amber"
                >
                  <Award className="h-3 w-3" />
                  {h}
                </span>
              ))}
            </div>
          </div>
        ))}
      </section>

      <section className="mt-10 space-y-4">
        <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-bench-orange dark:text-bench-amber">
          Leadership & Consulting
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {LEADERSHIP.map((lead) => (
            <div key={lead.organization} className="paper-card p-5">
              <div className="font-mono text-[11px] text-[var(--ink-muted)]">
                {lead.period}
              </div>
              <h3 className="mt-1 font-display text-base font-bold">
                {lead.organization}
              </h3>
              <div className="text-xs font-semibold text-bench-orange dark:text-bench-amber">
                {lead.role}
              </div>
              <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                {lead.highlights.map((h, idx) => (
                  <li key={idx}>{h}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
