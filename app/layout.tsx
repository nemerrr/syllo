import type { Metadata, Viewport } from 'next'
import './globals.css'
import { Toaster } from 'sonner'
import { ThemeProvider } from '@/components/ThemeProvider'

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://unipilot-weld.vercel.app'

export const viewport: Viewport = {
  themeColor: '#6366f1',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
}

export const metadata: Metadata = {
  title: { default: 'Syllo — Your Academic OS', template: '%s | Syllo' },
  description: 'Your academic life, intelligently organized. Syllo understands your courses, deadlines, and study material — then tells you exactly what to do next.',
  metadataBase: new URL(siteUrl),
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Syllo',
  },
  formatDetection: { telephone: false },
  openGraph: {
    title: 'Syllo — Your Academic OS',
    description: 'AI-powered academic operating system. Deadlines, study plans, AI tutor and course materials — all in one place.',
    url: siteUrl,
    siteName: 'Syllo',
    type: 'website',
    locale: 'en_US',
    images: [{ url: `${siteUrl}/og-image.png`, width: 1200, height: 630, alt: 'Syllo — Your Academic OS' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Syllo — Your Academic OS',
    description: 'AI-powered academic operating system for university students.',
    images: [`${siteUrl}/og-image.png`],
  },
  keywords: ['academic', 'university', 'AI tutor', 'study planner', 'student', 'course management'],
  robots: { index: true, follow: true },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="Syllo" />
        <link rel="apple-touch-icon" href="/apple-icon" />
        <link rel="apple-touch-startup-image" href="/apple-icon" />
      </head>
      <body className="bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 min-h-screen antialiased transition-colors duration-200">
        <ThemeProvider>
          {children}
          <Toaster position="bottom-right" theme="system" />
        </ThemeProvider>
      </body>
    </html>
  )
}
