import type { Metadata } from 'next'
import './globals.css'
import { Toaster } from 'sonner'

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://syllo.vercel.app'

export const metadata: Metadata = {
  title: { default: 'Syllo — Your Academic OS', template: '%s | Syllo' },
  description: 'Your academic life, intelligently organized. Syllo understands your courses, deadlines, and study material — then tells you exactly what to do next.',
  metadataBase: new URL(siteUrl),
  openGraph: {
    title: 'Syllo — Your Academic OS',
    description: 'AI-powered academic operating system. Deadlines, study plans, AI tutor and course materials — all in one place.',
    url: siteUrl,
    siteName: 'Syllo',
    type: 'website',
    locale: 'en_US',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Syllo — Your Academic OS',
    description: 'AI-powered academic operating system for university students.',
  },
  keywords: ['academic', 'university', 'AI tutor', 'study planner', 'student', 'course management'],
  robots: { index: true, follow: true },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className="bg-zinc-950 text-zinc-100 min-h-screen antialiased">
        {children}
        <Toaster position="bottom-right" theme="dark" />
      </body>
    </html>
  )
}
// Syllo - Mon Sep 14 19:53:48 EEST 2026
