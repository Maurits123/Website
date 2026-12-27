'use client'

import React, { useMemo, useState } from 'react'
import {
  BookOpen,
  Download,
  Maximize2,
  Minimize2,
  Search,
  Sparkles,
  X,
} from 'lucide-react'
import type { ParsedThesis } from '@/lib/thesis'
import { PROFILE } from '@/data/portfolio'

interface ThesisReaderProps {
  thesis: ParsedThesis
  defaultExpanded?: boolean
}

function highlightQuery(text: string, query: string): React.ReactNode {
  const q = query.trim()
  if (!q || q.length < 2) return text
  const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const parts = text.split(new RegExp(`(${escaped})`, 'gi'))
  return parts.map((part, idx) =>
    part.toLowerCase() === q.toLowerCase() ? (
      <mark
        key={idx}
        className="rounded bg-bench-amber/35 px-0.5 text-inherit dark:bg-bench-amber/45"
      >
        {part}
      </mark>
    ) : (
      part
    )
  )
}

export default function ThesisReader({
  thesis,
  defaultExpanded = false,
}: ThesisReaderProps) {
  const [activeTab, setActiveTab] = useState<string>('introduction')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedNote, setSelectedNote] = useState<number | null>(1)
  const [fontScale, setFontScale] = useState<'base' | 'lg'>('base')
  const [isFullscreen, setIsFullscreen] = useState(defaultExpanded)

  // Compute match counts per chapter for instant full-text search
  const searchStats = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (q.length < 2) return null
    const byChapter: Record<string, number> = {}
    let total = 0

    for (const ch of thesis.chapters) {
      let count = 0
      for (const sub of ch.subsections) {
        for (const p of sub.paragraphs) {
          const matches = p.raw.toLowerCase().split(q).length - 1
          count += matches
        }
      }
      byChapter[ch.id] = count
      total += count
    }

    let bibMatches = 0
    for (const item of [...thesis.bibliography.primary, ...thesis.bibliography.secondary]) {
      bibMatches += item.toLowerCase().split(q).length - 1
    }
    byChapter['bibliography'] = bibMatches
    total += bibMatches

    return { byChapter, total }
  }, [searchQuery, thesis])

  const activeChapter = useMemo(
    () => thesis.chapters.find((c) => c.id === activeTab) ?? null,
    [activeTab, thesis.chapters]
  )

  const containerClasses = isFullscreen
    ? 'fixed inset-3 z-50 flex flex-col overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-primary)] shadow-2xl sm:inset-6'
    : 'instrument-panel overflow-hidden'

  return (
    <div className={containerClasses}>
      {/* Monograph Spine & Controls Header */}
      <div className="border-b border-[var(--border-hairline)] bg-[var(--surface-chassis)] px-5 py-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-bench-orange dark:text-bench-amber">
              <span>{`${thesis.course} // PLAN II HONORS THESIS`}</span>
              <span className="text-[var(--ink-muted)]">·</span>
              <span>{thesis.date}</span>
              <span className="text-[var(--ink-muted)]">·</span>
              <span>{thesis.totalWords.toLocaleString()} WORDS</span>
            </div>
            <h3 className="mt-1 font-serif text-2xl font-semibold tracking-tight sm:text-3xl">
              {thesis.title}
            </h3>
            <p className="mt-0.5 font-serif text-sm italic text-[var(--ink-secondary)] sm:text-base">
              {thesis.subtitle}
            </p>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 font-mono text-[11px] text-[var(--ink-muted)]">
              {thesis.supervisors.map((sup) => (
                <span key={sup.name}>
                  {sup.role}: <strong className="text-[var(--ink-secondary)]">{sup.name}</strong> ({sup.department})
                </span>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-elevated)] p-0.5 font-mono text-[11px]">
              <button
                type="button"
                onClick={() => setFontScale('base')}
                className={`rounded px-2 py-1 ${
                  fontScale === 'base'
                    ? 'bg-bench-orange text-white dark:bg-bench-amber dark:text-bench-obsidian font-semibold'
                    : 'text-[var(--ink-muted)]'
                }`}
                aria-label="Standard serif size"
              >
                Aa
              </button>
              <button
                type="button"
                onClick={() => setFontScale('lg')}
                className={`rounded px-2 py-1 text-xs ${
                  fontScale === 'lg'
                    ? 'bg-bench-orange text-white dark:bg-bench-amber dark:text-bench-obsidian font-semibold'
                    : 'text-[var(--ink-muted)]'
                }`}
                aria-label="Large serif size"
              >
                Aa+
              </button>
            </div>

            <button
              type="button"
              onClick={() => setIsFullscreen((v) => !v)}
              className="tactile-btn-secondary py-1.5 px-3 text-[11px]"
            >
              {isFullscreen ? (
                <>
                  <Minimize2 className="h-3.5 w-3.5" />
                  <span>Dock</span>
                </>
              ) : (
                <>
                  <Maximize2 className="h-3.5 w-3.5" />
                  <span>Expand Reader</span>
                </>
              )}
            </button>

            <a
              href={PROFILE.thesisPdfPath}
              download="Maurits_Deman_Orientalism_in_Dune_Thesis.pdf"
              className="tactile-btn-primary py-1.5 px-3 text-[11px]"
            >
              <Download className="h-3.5 w-3.5" />
              <span>PDF (771 KB)</span>
            </a>
          </div>
        </div>

        {/* Search + Chapter Navigation Strip */}
        <div className="mt-4 flex flex-col gap-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ink-muted)]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search thesis text & citations (e.g. Edward Said, Ibn Khaldun, Butlerian Jihad, CHOAM, Shai-hulud)..."
              aria-label="Search Orientalism in Dune thesis"
              className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-elevated)] py-2 pl-9 pr-24 font-mono text-xs placeholder:text-[var(--ink-muted)] focus:border-bench-orange focus:outline-none"
            />
            {searchStats && (
              <span className=" absolute right-3 top-1/2 -translate-y-1/2 font-mono text-[10px] font-semibold text-bench-orange dark:text-bench-amber">
                {searchStats.total} {searchStats.total === 1 ? 'MATCH' : 'MATCHES'}
              </span>
            )}
          </div>

          <div
            className="flex flex-wrap gap-1.5"
            role="tablist"
            aria-label="Thesis Chapters"
          >
            {thesis.chapters.map((ch) => {
              const active = activeTab === ch.id
              const hits = searchStats?.byChapter[ch.id] ?? 0
              return (
                <button
                  key={ch.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(ch.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-mono text-[11px] transition-all ${
                    active
                      ? 'border-bench-orange bg-bench-orange text-white dark:border-bench-amber dark:bg-bench-amber dark:text-bench-obsidian font-semibold'
                      : 'border-[var(--border-hairline)] bg-[var(--surface-elevated)] text-[var(--ink-secondary)] hover:border-bench-orange/60'
                  }`}
                >
                  <span>{ch.numeral}.</span>
                  <span className="max-w-[165px] truncate">{ch.title}</span>
                  {searchStats && hits > 0 && (
                    <span className="rounded-full bg-black/20 px-1.5 py-0.2 text-[10px]">
                      {hits}
                    </span>
                  )}
                </button>
              )
            })}
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'bibliography'}
              onClick={() => setActiveTab('bibliography')}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-mono text-[11px] transition-all ${
                activeTab === 'bibliography'
                  ? 'border-bench-orange bg-bench-orange text-white dark:border-bench-amber dark:bg-bench-amber dark:text-bench-obsidian font-semibold'
                  : 'border-[var(--border-hairline)] bg-[var(--surface-elevated)] text-[var(--ink-secondary)] hover:border-bench-orange/60'
              }`}
            >
              <BookOpen className="h-3 w-3" />
              <span>VI. Bibliography</span>
              {searchStats && (searchStats.byChapter['bibliography'] ?? 0) > 0 && (
                <span className="rounded-full bg-black/20 px-1.5 text-[10px]">
                  {searchStats.byChapter['bibliography']}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Pinned Interactive Footnote Citation Bar */}
      {selectedNote !== null && thesis.footnotes[selectedNote] && (
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border-hairline)] bg-bench-orange/8 px-5 py-2.5 dark:bg-bench-amber/10">
          <div className="text-xs leading-relaxed">
            <span className="mr-2 inline-flex items-center gap-1 rounded bg-bench-orange px-1.5 py-0.5 font-mono text-[10px] font-bold text-white dark:bg-bench-amber dark:text-bench-obsidian">
              <Sparkles className="h-2.5 w-2.5" />
              NOTE [{selectedNote}]
            </span>
            <span className="font-serif text-[var(--ink-primary)]">
              {thesis.footnotes[selectedNote]}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setSelectedNote(null)}
            className="shrink-0 rounded p-1 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
            aria-label="Dismiss footnote inspector"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Editorial Fraunces Reading Surface */}
      <div
        className={`overflow-y-auto bg-[var(--surface-elevated)] px-5 py-6 sm:px-8 ${
          isFullscreen ? 'flex-1' : 'max-h-[580px]'
        }`}
      >
        {activeChapter ? (
          <article className="mx-auto max-w-2xl">
            <header className="mb-6 border-b border-[var(--border-hairline)] pb-4">
              <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">
                <span>CHAPTER {activeChapter.numeral}</span>
                <span>
                  {activeChapter.wordCount.toLocaleString()} WORDS · ~
                  {activeChapter.readingMinutes} MIN READ
                </span>
              </div>
              <h4 className="mt-1 font-serif text-xl font-semibold sm:text-2xl">
                {activeChapter.numeral}. {activeChapter.title}
              </h4>
            </header>

            <div
              className={`space-y-6 font-serif leading-[1.82] text-[var(--ink-primary)] ${
                fontScale === 'lg' ? 'text-lg' : 'text-[16px]'
              }`}
            >
              {activeChapter.subsections.map((sub, sIdx) => (
                <section key={sIdx} className="space-y-4">
                  {sub.title && (
                    <h5 className="pt-2 font-serif text-lg font-semibold text-bench-orange dark:text-bench-amber">
                      {sub.title}
                    </h5>
                  )}
                  {sub.paragraphs.map((para, pIdx) => {
                    const q = searchQuery.trim().toLowerCase()
                    if (
                      q.length >= 2 &&
                      !para.raw.toLowerCase().includes(q)
                    ) {
                      return null
                    }

                    if (para.isBlockQuote) {
                      return (
                        <blockquote
                          key={pIdx}
                          className="my-4 border-l-2 border-bench-orange bg-[var(--surface-chassis)]/55 py-3 pl-4 pr-3 italic text-[var(--ink-secondary)] dark:border-bench-amber"
                        >
                          {para.segments.map((seg, segIdx) =>
                            seg.type === 'footnote' && seg.noteNumber ? (
                              <button
                                key={segIdx}
                                type="button"
                                onClick={() => setSelectedNote(seg.noteNumber!)}
                                className="mx-0.5 inline-flex -translate-y-1 items-center rounded bg-bench-orange/15 px-1 font-mono text-[10px] font-semibold not-italic text-bench-orange hover:bg-bench-orange hover:text-white dark:bg-bench-amber/20 dark:text-bench-amber"
                                title={thesis.footnotes[seg.noteNumber]}
                              >
                                [{seg.value}]
                              </button>
                            ) : (
                              <React.Fragment key={segIdx}>
                                {highlightQuery(seg.value, searchQuery)}
                              </React.Fragment>
                            )
                          )}
                        </blockquote>
                      )
                    }

                    return (
                      <p key={pIdx}>
                        {para.segments.map((seg, segIdx) =>
                          seg.type === 'footnote' && seg.noteNumber ? (
                            <button
                              key={segIdx}
                              type="button"
                              onClick={() => setSelectedNote(seg.noteNumber!)}
                              className="mx-0.5 inline-flex -translate-y-1 items-center rounded bg-bench-orange/15 px-1 font-mono text-[10px] font-semibold text-bench-orange transition-colors hover:bg-bench-orange hover:text-white dark:bg-bench-amber/20 dark:text-bench-amber"
                              title={thesis.footnotes[seg.noteNumber]}
                            >
                              [{seg.value}]
                            </button>
                          ) : (
                            <React.Fragment key={segIdx}>
                              {highlightQuery(seg.value, searchQuery)}
                            </React.Fragment>
                          )
                        )}
                      </p>
                    )
                  })}
                </section>
              ))}
            </div>

            {/* Chapter Stepper Footer */}
            <div className="mt-8 flex items-center justify-between border-t border-[var(--border-hairline)] pt-4 font-mono text-xs">
              <span className="text-[var(--ink-muted)]">
                Click any superscript [n] to inspect scholarly footnotes
              </span>
              {(() => {
                const idx = thesis.chapters.findIndex((c) => c.id === activeChapter.id)
                const next = thesis.chapters[idx + 1]
                return next ? (
                  <button
                    type="button"
                    onClick={() => setActiveTab(next.id)}
                    className="font-semibold text-bench-orange hover:underline dark:text-bench-amber"
                  >
                    Next: {next.numeral}. {next.title} →
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setActiveTab('bibliography')}
                    className="font-semibold text-bench-orange hover:underline dark:text-bench-amber"
                  >
                    Next: VI. Bibliography →
                  </button>
                )
              })()}
            </div>
          </article>
        ) : (
          <div className="mx-auto max-w-2xl space-y-6 font-serif">
            <div>
              <h4 className="font-mono text-xs font-bold uppercase tracking-wider text-bench-orange dark:text-bench-amber">
                Primary Sources ({thesis.bibliography.primary.length})
              </h4>
              <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                {thesis.bibliography.primary.map((entry, idx) => (
                  <li key={idx} className="pl-5 -indent-5">
                    {highlightQuery(entry, searchQuery)}
                  </li>
                ))}
              </ul>
            </div>

            <div className="border-t border-[var(--border-hairline)] pt-5">
              <h4 className="font-mono text-xs font-bold uppercase tracking-wider text-bench-orange dark:text-bench-amber">
                Secondary Sources ({thesis.bibliography.secondary.length})
              </h4>
              <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                {thesis.bibliography.secondary.map((entry, idx) => (
                  <li key={idx} className="pl-5 -indent-5">
                    {highlightQuery(entry, searchQuery)}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
