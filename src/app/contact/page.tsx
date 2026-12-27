import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import ContactBenchForm from '@/components/ContactBenchForm'

export const metadata: Metadata = {
  title: 'Contact & Resume',
  description:
    'Contact Maurits Deman — Memory Validation Engineer in Austin, TX. Verified email, LinkedIn, GitHub, Resume PDF, and direct Formspree dispatch.',
}

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 border-b border-[var(--border-hairline)] pb-5">
        <Link
          href="/#chapter-contact"
          className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider text-bench-orange hover:underline dark:text-bench-amber"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Return to 3D Validation Bench</span>
        </Link>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-4xl">
          Contact & Curriculum Vitae
        </h1>
        <p className="mt-2 text-sm text-[var(--ink-secondary)] sm:text-base">
          Based in Austin, TX. Connect regarding silicon memory validation, RF/hardware engineering, systems architecture, or research.
        </p>
      </div>

      <ContactBenchForm />
    </div>
  )
}
