'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { createClient } from '@/lib/supabase/client'
import { SylloWordmark } from '@/components/ui/SylloLogo'

const pageTitles: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/courses': 'Courses',
  '/schedule': 'My Schedule',
  '/tools': 'Study Tools',
  '/planner': 'Planner',
  '/calendar': 'Calendar',
  '/ai': 'AI Tutor',
  '/progress': 'Progress',
  '/settings': 'Settings',
}

export default function MobileHeader() {
  const pathname = usePathname()
  const [initials, setInitials] = useState('?')

  useEffect(() => {
    const cached = sessionStorage.getItem('syllo_initials')
    if (cached) { setInitials(cached); return }
    const supabase = createClient()
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user) return
      supabase.from('student_profiles').select('full_name').eq('user_id', user.id).single().then(({ data }) => {
        const name = data?.full_name || user.email || ''
        const parts = name.split(' ').filter(Boolean)
        let computed = '?'
        if (parts.length >= 2) computed = (parts[0][0] + parts[1][0]).toUpperCase()
        else if (parts[0]) computed = parts[0].slice(0, 2).toUpperCase()
        setInitials(computed)
        sessionStorage.setItem('syllo_initials', computed)
      })
    })
  }, [])

  let title = 'Syllo'
  for (const [route, label] of Object.entries(pageTitles)) {
    if (pathname === route || pathname.startsWith(route + '/')) {
      title = label
      break
    }
  }

  const isAI = pathname.startsWith('/ai')

  return (
    <header className="lg:hidden fixed top-0 left-0 right-0 z-50 bg-zinc-950/90 backdrop-blur-md saturate-150 border-b border-zinc-800/40 shadow-sm shadow-black/20 flex items-center px-4" style={{ paddingTop: 'env(safe-area-inset-top)', minHeight: 'calc(3.5rem + env(safe-area-inset-top))' }}>
      {/* Logo */}
      <Link href="/dashboard">
        <SylloWordmark markSize={26} tagline={false} />
      </Link>

      {/* Page title */}
      {!isAI && (
        <span className="absolute left-1/2 -translate-x-1/2 text-sm font-semibold text-zinc-100">
          {title}
        </span>
      )}

      {/* Avatar → Settings */}
      <motion.div
        whileTap={{ scale: 0.88 }}
        transition={{ type: 'spring', bounce: 0, duration: 0.2 }}
        className="ml-auto -mr-1"
      >
        <Link href="/settings" className="flex items-center justify-center w-11 h-11 rounded-full">
          <div className="w-9 h-9 bg-indigo-500 rounded-full flex items-center justify-center shadow shadow-indigo-500/30">
            <span className="text-xs font-black text-white">{initials}</span>
          </div>
        </Link>
      </motion.div>
    </header>
  )
}
