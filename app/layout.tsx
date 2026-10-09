import type { Metadata, Viewport } from 'next'
import './globals.css'
import { Toaster } from 'sonner'
import { ThemeProvider } from '@/components/ThemeProvider'

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://syllolb.vercel.app'

export const viewport: Viewport = {
  themeColor: '#6366f1',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
}

export const metadata: Metadata = {
  title: { default: 'Syllo — Study smarter. Stress less.', template: '%s | Syllo' },
  description: 'Syllo is an AI academic assistant for university students. Get a personal AI tutor, smart study plans, and deadline tracking — all in one place.',
  metadataBase: new URL(siteUrl),
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Syllo',
  },
  formatDetection: { telephone: false },
  openGraph: {
    title: 'Syllo — Study smarter. Stress less.',
    description: 'AI academic assistant for university students. Personalized tutor, study plans, and deadline tracking.',
    url: siteUrl,
    siteName: 'Syllo',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: `${siteUrl}/opengraph-image`,
        width: 1200,
        height: 630,
        alt: 'Syllo — Your Academic OS',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Syllo — Study smarter. Stress less.',
    description: 'AI academic assistant for university students. Personalized tutor, study plans, and deadline tracking.',
    images: [`${siteUrl}/opengraph-image`],
  },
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
        <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
        <link rel="apple-touch-icon" sizes="512x512" href="/apple-touch-icon.png" />
        <style>{`html { scroll-padding-top: 80px; }`}</style>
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
