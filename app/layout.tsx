import type { Metadata } from 'next'
import './globals.css'
import { Toaster } from 'sonner'

export const metadata: Metadata = {
  title: 'UniPilot — Your Academic OS',
  description: 'AI-powered university academic operating system',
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
