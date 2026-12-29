'use client'

import Link from 'next/link'
import { PROFILE } from '@/data/portfolio'
import { useTheme } from './ThemeProvider'
import { useBench } from './BenchContext'

export default function Footer() {
  const { isCleanroom } = useTheme()
  const { introAvailable, replayIntro } = useBench()

  return (
    <footer className="border-t border-[var(--border-hairline)] bg-[var(--surface-chassis)]/70">
      <div className="mx-auto flex max-w-[1520px] flex-col items-start justify-between gap-4 px-4 py-8 sm:flex-row sm:items-center sm:px-6 lg:px-8">
        <div className="space-y-1">
          <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider">
            <span className="h-2 w-2 rounded-full bg-bench-orange dark:bg-bench-amber" />
            <span>{PROFILE.fullName}</span>
            <span className="text-[var(--ink-muted)]">{`// ${PROFILE.benchSerial}`}</span>
          </div>
          <p className="text-xs text-[var(--ink-secondary)]">
            {PROFILE.role} · {PROFILE.academicHeadline} · {PROFILE.location}
          </p>
          <p className="font-mono text-[11px] text-[var(--ink-muted)]">
            Calibration: {isCleanroom ? 'CLEANROOM DARK LAB' : 'DAYLIGHT STUDIO'} · Zero
            Client JSON Waterfalls · WebGL R3F Instrument Stage
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 font-mono text-xs uppercase tracking-wider">
          {introAvailable && (
            <button
              type="button"
              onClick={replayIntro}
              className="scope-focus uppercase tracking-wider text-bench-orange transition-colors hover:underline dark:text-bench-amber"
            >
              Replay power-on
            </button>
          )}
          <Link
            href="/projects"
            className="text-[var(--ink-secondary)] transition-colors hover:text-bench-orange"
          >
            Projects
          </Link>
          <Link
            href="/thesis"
            className="text-[var(--ink-secondary)] transition-colors hover:text-bench-orange"
          >
            Dune Thesis
          </Link>
          <Link
            href="/about"
            className="text-[var(--ink-secondary)] transition-colors hover:text-bench-orange"
          >
            CV & Specs
          </Link>
          <a
            href={PROFILE.github}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[var(--ink-secondary)] transition-colors hover:text-bench-orange"
          >
            GitHub
          </a>
          <a
            href={PROFILE.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[var(--ink-secondary)] transition-colors hover:text-bench-orange"
          >
            LinkedIn
          </a>
          <a
            href={`mailto:${PROFILE.email}`}
            className="text-[var(--ink-secondary)] transition-colors hover:text-bench-orange"
          >
            {PROFILE.email}
          </a>
        </div>
      </div>
    </footer>
  )
}
