import type { Metadata } from 'next'
import { getParsedThesis } from '@/lib/thesis'
import IntroLabClient from '@/components/intro/IntroLabClient'

export const metadata: Metadata = {
  title: 'Intro Lab',
  robots: { index: false, follow: false },
}

export default function IntroLabPage() {
  const thesis = getParsedThesis()
  return (
    <>
      <link
        rel="preload"
        href="/models/business-card-pcb.glb"
        as="fetch"
        crossOrigin="anonymous"
      />
      <IntroLabClient thesis={thesis} />
    </>
  )
}
