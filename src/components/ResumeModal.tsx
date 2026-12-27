'use client'

import React, { useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Download, ExternalLink, X } from 'lucide-react'
import { PROFILE } from '@/data/portfolio'
import { useBench } from './BenchContext'

export default function ResumeModal() {
  const { isResumeOpen, setIsResumeOpen } = useBench()

  useEffect(() => {
    if (!isResumeOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsResumeOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isResumeOpen, setIsResumeOpen])

  return (
    <AnimatePresence>
      {isResumeOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="Maurits Deman Resume Viewer"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsResumeOpen(false)}
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            className="relative z-10 flex h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-primary)] shadow-2xl"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] bg-[var(--surface-chassis)] px-5 py-3.5">
              <div>
                <div className="font-mono text-xs font-bold uppercase tracking-wider">
                  {PROFILE.fullName} — Curriculum Vitae
                </div>
                <div className="font-mono text-[11px] text-[var(--ink-muted)]">
                  Current Role: {PROFILE.role} (Jun 2026 – Present) · PDF Archive Below
                </div>
              </div>

              <div className="flex items-center gap-2">
                <a
                  href={PROFILE.resumePath}
                  download="Maurits_Deman_Resume.pdf"
                  className="tactile-btn-primary py-1.5 text-[11px]"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download PDF</span>
                </a>
                <a
                  href={PROFILE.resumePath}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="tactile-btn-secondary py-1.5 text-[11px]"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>New Tab</span>
                </a>
                <button
                  type="button"
                  onClick={() => setIsResumeOpen(false)}
                  className="rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-elevated)] p-1.5 hover:border-bench-orange"
                  aria-label="Close resume viewer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 bg-neutral-900">
              <iframe
                src={PROFILE.resumePath}
                title="Maurits Deman Resume PDF"
                className="h-full w-full border-0"
              />
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
