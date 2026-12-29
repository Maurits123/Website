import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { getParsedThesis } from '@/lib/thesis'
import ThesisReader from '@/components/ThesisReader'

export const metadata: Metadata = {
  title: 'Orientalism in Dune — Plan II Honors Thesis',
  description:
    "Full interactive monograph reader for Maurits Deman's UT Austin Plan II Honors senior thesis: Orientalism in Dune: A Literary Analysis of the Use of Orientalism and Orientalist Tropes in Frank Herbert's Dune (April 2025).",
}

export default function ThesisPage() {
  const thesis = getParsedThesis()

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-6">
        <Link
          href="/#chapter-thesis"
          className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider text-bench-orange hover:underline dark:text-bench-amber"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Return to Validation Bench</span>
        </Link>
      </div>

      <ThesisReader thesis={thesis} />
    </div>
  )
}
