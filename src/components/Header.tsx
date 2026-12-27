'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useState } from 'react'
import { FileText, Menu, X } from 'lucide-react'
import { BENCH_CHAPTERS, ChapterId, PROFILE } from '@/data/portfolio'
import { useTheme } from './ThemeProvider'
import { useBench } from './BenchContext'

export default function Header() {
  const pathname = usePathname()
  const router = useRouter()
  const { isCleanroom, toggleMode } = useTheme()
  const { activeChapter, navigateToChapter, setIsResumeOpen } = useBench()
  const [mobileOpen, setMobileOpen] = useState(false)

  const handleChapterClick = (chapterId: ChapterId) => {
    setMobileOpen(false)
    if (pathname === '/') {
      navigateToChapter(chapterId)
    } else {
      router.push(`/#chapter-${chapterId}`)
    }
  }

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-hairline)] bg-[var(--surface-primary)]/88 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1520px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Left: Machined Monogram & Bench Identity */}
        <div className="flex items-center gap-3">
          <Link
            href="/"
            onClick={(e) => {
              if (pathname === '/') {
                e.preventDefault()
                navigateToChapter('profile')
              }
            }}
            className="group flex items-center gap-2.5"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border-hairline)] bg-[var(--surface-chassis)] font-mono text-xs font-bold tracking-tight text-bench-orange shadow-recessed dark:text-bench-amber dark:shadow-recessed-dark">
              {PROFILE.monogram}
            </span>
            <div className="flex flex-col">
              <span className="font-display text-sm font-bold tracking-tight sm:text-base">
                {PROFILE.name}
              </span>
              <span className="hidden font-mono text-[10px] uppercase tracking-wider text-[var(--ink-muted)] xl:inline">
                {PROFILE.benchSerial} · AMD MEMORY VALIDATION
              </span>
            </div>
          </Link>
        </div>

        {/* Center: 5-Position Rotary Chapter Detent Selector */}
        <nav
          aria-label="Validation Bench Chapters"
          className="hidden items-center gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-chassis)] p-1 lg:flex"
        >
          {BENCH_CHAPTERS.map((chap) => {
            const isHomeActive = pathname === '/' && activeChapter === chap.id
            const isSubrouteActive =
              (pathname === '/projects' && chap.id === 'projects') ||
              (pathname === '/thesis' && chap.id === 'thesis') ||
              (pathname === '/about' && chap.id === 'experience') ||
              (pathname === '/contact' && chap.id === 'contact')
            const active = isHomeActive || isSubrouteActive

            return (
              <button
                key={chap.id}
                type="button"
                onClick={() => handleChapterClick(chap.id)}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider transition-all ${
                  active
                    ? 'bg-[var(--surface-elevated)] font-semibold text-bench-orange shadow-sm dark:text-bench-amber'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full transition-colors ${
                    active ? 'bg-bench-orange dark:bg-bench-amber' : 'bg-transparent'
                  }`}
                />
                <span>{chap.code}</span>
                <span>{chap.shortLabel}</span>
              </button>
            )
          })}
        </nav>

        {/* Right: Resume Trigger + Tactile Cleanroom Lab Switch */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setIsResumeOpen(true)}
            className="hidden items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-chassis)] px-3 py-1.5 font-mono text-[11px] font-medium uppercase tracking-wider transition-colors hover:border-bench-orange sm:inline-flex"
          >
            <FileText className="h-3.5 w-3.5 text-bench-orange dark:text-bench-amber" />
            <span>Resume</span>
          </button>

          {/* Tactile Dual-Mode Mechanical Rocker Switch */}
          <button
            type="button"
            onClick={toggleMode}
            data-testid="cleanroom-header-toggle"
            aria-label={
              isCleanroom ? 'Switch to Daylight Studio Mode' : 'Switch to Cleanroom Dark Lab Mode'
            }
            className="group relative inline-flex items-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-chassis)] px-2.5 py-1.5 font-mono text-[11px] uppercase tracking-wider transition-all hover:border-bench-orange"
          >
            <span
              className={`h-2 w-2 rounded-full transition-all ${
                isCleanroom
                  ? 'bg-bench-cyan shadow-[0_0_8px_#38BDF8]'
                  : 'bg-bench-amber shadow-[0_0_6px_#F59E0B]'
              }`}
            />
            <span className="font-semibold">
              {isCleanroom ? 'Cleanroom' : 'Daylight'}
            </span>
            <span className="relative flex h-4 w-7 items-center rounded-full bg-black/15 p-0.5 dark:bg-black/55">
              <span
                className={`h-3 w-3 rounded-full transition-transform duration-200 ${
                  isCleanroom
                    ? 'translate-x-3 bg-bench-amber'
                    : 'translate-x-0 bg-bench-graphite'
                }`}
              />
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="inline-flex items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-chassis)] p-2 lg:hidden"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Chapter Drawer */}
      {mobileOpen && (
        <div className="border-t border-[var(--border-hairline)] bg-[var(--surface-primary)] px-4 py-4 lg:hidden">
          <div className="flex flex-col gap-1.5">
            {BENCH_CHAPTERS.map((chap) => (
              <button
                key={chap.id}
                type="button"
                onClick={() => handleChapterClick(chap.id)}
                className="flex items-center justify-between rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-chassis)] px-3.5 py-2.5 font-mono text-xs uppercase tracking-wider"
              >
                <span>{chap.label}</span>
                <span className="text-[10px] text-[var(--ink-muted)]">
                  {chap.telemetryUnit}
                </span>
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false)
                setIsResumeOpen(true)
              }}
              className="mt-1 tactile-btn-primary w-full"
            >
              <FileText className="h-3.5 w-3.5" />
              <span>View / Download Resume PDF</span>
            </button>
          </div>
        </div>
      )}
    </header>
  )
}
