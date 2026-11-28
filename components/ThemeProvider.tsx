'use client'

import { ThemeProvider as NextThemesProvider } from 'next-themes'

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="dark"
      enableSystem={false}
      storageKey="syllo-theme"
      themes={['dark', 'light', 'purple-dark', 'purple-light']}
    >
      {children}
    </NextThemesProvider>
  )
}
