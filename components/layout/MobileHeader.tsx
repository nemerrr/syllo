'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { SylloMark } from '@/components/ui/SylloLogo'

const pageTitles: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/courses': 'Courses',
  '/schedule': 'Schedule',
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
        const n = data?.full_name || user.email || ''
        const parts = n.split(' ').filter(Boolean)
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
    if (pathname === route || pathname.startsWith(route + '/')) { title = label; break }
  }

  const isAI = pathname.startsWith('/ai')

  return (
    <header
      className="lg:hidden fixed top-0 left-0 right-0 z-50"
      style={{
        background: 'rgba(9,9,15,0.92)',
        backdropFilter: 'blur(20px)',
        borderBottom: '1px solid rgba(255,255,255,0.05)',
        paddingTop: 'env(safe-area-inset-top, 0px)',
      }}
    >
      {/* Content row — always 56px tall, sits below the status bar */}
      <div className="h-14 flex items-center px-4 gap-3 relative">

        {/* Logo */}
        <Link href="/dashboard" className="shrink-0">
          <SylloMark size={28} />
        </Link>

        {/* Title */}
        {!isAI && (
          <span className="absolute left-1/2 -translate-x-1/2 text-[13px] font-bold text-white/90 tracking-tight">
            {title}
          </span>
        )}

        {/* Right: avatar */}
        <div className="ml-auto">
          <Link href="/settings"
            className="w-9 h-9 rounded-full flex items-center justify-center text-[11px] font-black text-white shrink-0"
            style={{ background: 'linear-gradient(135deg,#6366f1,#4f46e5)', boxShadow: '0 2px 12px rgba(99,102,241,0.35)' }}>
            {initials}
          </Link>
        </div>
      </div>
    </header>
  )
}
