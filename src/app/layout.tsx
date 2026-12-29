import type { Metadata } from 'next'
import { Space_Grotesk, IBM_Plex_Mono, Fraunces } from 'next/font/google'
import './globals.css'
import ThemeProvider from '@/components/ThemeProvider'
import { BenchProvider } from '@/components/BenchContext'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import ProjectDrawer from '@/components/ProjectDrawer'
import ResumeModal from '@/components/ResumeModal'
import IntroHost from '@/components/intro/IntroHost'
import { INTRO_BOOT_SCRIPT } from '@/components/intro/introSession'
import { PROFILE } from '@/data/portfolio'

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  variable: '--font-space-grotesk',
  display: 'swap',
})

const plexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-plex-mono',
  display: 'swap',
})

const fraunces = Fraunces({
  subsets: ['latin'],
  variable: '--font-fraunces',
  display: 'swap',
})

export const metadata: Metadata = {
  metadataBase: new URL(PROFILE.siteUrl),
  title: {
    default: 'Maurits Deman — Memory Validation Engineer | Hardware, RF & Systems',
    template: '%s | Maurits Deman',
  },
  description:
    'Validation Bench of Maurits Deman — Memory Validation Engineer at AMD, UT Austin MSE ECE (4.0 GPA) & BS ECE / BA Plan II Honors (Phi Beta Kappa). Silicon memory validation, 13.56 MHz NFC hardware, Linux OS engineering, and postcolonial Dune scholarship.',
  keywords: [
    'Maurits Deman',
    'AMD Memory Validation Engineer',
    'NXP Mixed Signal SOC ATE',
    'LPDDR5 DDR5 Validation',
    'UT Austin Electrical and Computer Engineering',
    'Plan II Honors',
    'SofaOS',
    'BusinessCardPCB',
    'Orientalism in Frank Herbert Dune',
  ],
  authors: [{ name: 'Maurits Deman', url: PROFILE.siteUrl }],
  creator: 'Maurits Deman',
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: PROFILE.siteUrl,
    title: 'Maurits Deman — Validation Bench (Silicon, RF, Systems & Humanities)',
    description:
      'Interactive 3D Validation Bench, KiCad NFC BusinessCardPCB, DDR5/RF GLSL oscilloscope shaders, SofaOS, and Plan II Honors Dune monograph.',
    siteName: 'Maurits Deman',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Maurits Deman — Memory Validation Engineer',
    description:
      'Silicon memory validation at AMD, UT Austin MSE ECE & Plan II Honors, interactive 3D Validation Bench.',
  },
  robots: {
    index: true,
    follow: true,
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html
      lang="en"
      className={`${spaceGrotesk.variable} ${plexMono.variable} ${fraunces.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: INTRO_BOOT_SCRIPT }} />
      </head>
      <body className="flex min-h-screen flex-col font-sans antialiased">
        <ThemeProvider>
          <BenchProvider>
            <Header />
            <main className="flex-1">{children}</main>
            <Footer />
            <ProjectDrawer />
            <ResumeModal />
            <IntroHost />
          </BenchProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
