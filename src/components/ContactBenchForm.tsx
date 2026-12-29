'use client'

import React, { useState } from 'react'
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Github,
  Linkedin,
  Mail,
  Send,
} from 'lucide-react'
import { PROFILE } from '@/data/portfolio'
import { useBench } from './BenchContext'

export default function ContactBenchForm() {
  const { setIsResumeOpen } = useBench()
  const [copied, setCopied] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
  })
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle')

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(PROFILE.email)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Fallback no-op if clipboard blocked
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setStatus('submitting')
    try {
      const response = await fetch(PROFILE.formspreeEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(formData),
      })
      if (response.ok) {
        setStatus('success')
        setFormData({ name: '', email: '', subject: '', message: '' })
      } else {
        setStatus('error')
      }
    } catch {
      setStatus('error')
    }
  }

  return (
    <div className="space-y-5">
      {/* Verified Contact Channels & Resume Dock */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="paper-card flex flex-col justify-between p-4">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">
              VERIFIED EMAIL // UT AUSTIN
            </span>
            <Mail className="h-4 w-4 text-bench-orange dark:text-bench-amber" />
          </div>
          <a
            href={`mailto:${PROFILE.email}`}
            className="mt-2 truncate font-mono text-sm font-semibold hover:text-bench-orange"
          >
            {PROFILE.email}
          </a>
          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              onClick={copyEmail}
              className="inline-flex items-center gap-1 rounded border border-[var(--border-hairline)] bg-[var(--surface-chassis)] px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider hover:border-bench-orange"
            >
              {copied ? (
                <>
                  <Check className="h-3 w-3 text-bench-pcb dark:text-bench-cyan" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  <span>Copy Address</span>
                </>
              )}
            </button>
            <a
              href={`mailto:${PROFILE.email}`}
              className="inline-flex items-center gap-1 rounded border border-[var(--border-hairline)] bg-[var(--surface-chassis)] px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider hover:border-bench-orange"
            >
              <span>Mailto</span>
              <ExternalLink className="h-2.5 w-2.5" />
            </a>
          </div>
        </div>

        <div className="paper-card flex flex-col justify-between p-4">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">
              CURRICULUM VITAE // PDF
            </span>
            <FileText className="h-4 w-4 text-bench-orange dark:text-bench-amber" />
          </div>
          <div className="mt-2 font-display text-sm font-semibold">
            Maurits Deman — Resume (1 Page)
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setIsResumeOpen(true)}
              className="tactile-btn-primary py-1.5 px-3 text-[10px]"
            >
              <FileText className="h-3 w-3" />
              <span>Preview Inline</span>
            </button>
            <a
              href={PROFILE.resumePath}
              download="Maurits_Deman_Resume.pdf"
              className="tactile-btn-secondary py-1.5 px-3 text-[10px]"
            >
              <Download className="h-3 w-3" />
              <span>Download</span>
            </a>
          </div>
        </div>

        <a
          href={PROFILE.linkedin}
          target="_blank"
          rel="noopener noreferrer"
          className="paper-card group flex items-center justify-between p-4 hover:border-bench-orange"
        >
          <div>
            <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">
              LINKEDIN PROFILE
            </div>
            <div className="mt-1 font-mono text-xs font-semibold group-hover:text-bench-orange">
              linkedin.com/in/maurits-deman
            </div>
          </div>
          <Linkedin className="h-4 w-4 text-[var(--ink-muted)] group-hover:text-bench-orange" />
        </a>

        <a
          href={PROFILE.github}
          target="_blank"
          rel="noopener noreferrer"
          className="paper-card group flex items-center justify-between p-4 hover:border-bench-orange"
        >
          <div>
            <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">
              GITHUB REPOSITORIES
            </div>
            <div className="mt-1 font-mono text-xs font-semibold group-hover:text-bench-orange">
              github.com/Maurits123
            </div>
          </div>
          <Github className="h-4 w-4 text-[var(--ink-muted)] group-hover:text-bench-orange" />
        </a>
      </div>

      {/* Formspree Dispatch Console */}
      <form onSubmit={handleSubmit} className="instrument-panel space-y-4 p-5 sm:p-6">
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
          <div>
            <h3 className="font-mono text-xs font-bold uppercase tracking-wider">
              DIRECT BENCH DISPATCH
            </h3>
            <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
              Reach out regarding silicon/memory engineering, hardware design, research, or Austin coffee.
            </p>
          </div>
          <span className="font-mono text-[10px] uppercase text-bench-pcb dark:text-bench-cyan">
            READY
          </span>
        </div>

        {status === 'success' && (
          <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 font-mono text-xs text-emerald-800 dark:text-emerald-300">
            Transmission acknowledged. Thank you—Maurits will respond shortly.
          </div>
        )}

        {status === 'error' && (
          <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 font-mono text-xs text-red-800 dark:text-red-300">
            Dispatch error. Please retry or{' '}
            <a
              href={`mailto:${PROFILE.email}?subject=${encodeURIComponent(formData.subject)}&body=${encodeURIComponent(formData.message)}`}
              className="font-semibold underline"
            >
              send this message to {PROFILE.email}
            </a>{' '}
            from your email app.
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="bench-name"
              className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-[var(--ink-secondary)]"
            >
              Name
            </label>
            <input
              id="bench-name"
              name="name"
              type="text"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="Jane Doe"
              className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-3 py-2 text-sm focus:border-bench-orange focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="bench-email"
              className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-[var(--ink-secondary)]"
            >
              Return Email
            </label>
            <input
              id="bench-email"
              name="email"
              type="email"
              required
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              placeholder="jane@company.com"
              className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-3 py-2 text-sm focus:border-bench-orange focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="bench-subject"
            className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-[var(--ink-secondary)]"
          >
            Subject
          </label>
          <input
            id="bench-subject"
            name="subject"
            type="text"
            required
            value={formData.subject}
            onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
            placeholder="Memory Validation / Hardware Collaboration"
            className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-3 py-2 text-sm focus:border-bench-orange focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="bench-message"
            className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-[var(--ink-secondary)]"
          >
            Message Payload
          </label>
          <textarea
            id="bench-message"
            name="message"
            rows={4}
            required
            value={formData.message}
            onChange={(e) => setFormData({ ...formData, message: e.target.value })}
            placeholder="Write your message..."
            className="w-full resize-none rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-3 py-2 text-sm focus:border-bench-orange focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={status === 'submitting'}
          className="tactile-btn-primary w-full py-3 disabled:opacity-60"
        >
          <Send className="h-3.5 w-3.5" />
          <span>{status === 'submitting' ? 'Transmitting...' : 'Transmit Message'}</span>
        </button>
      </form>
    </div>
  )
}
