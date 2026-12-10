'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { SylloMark } from '@/components/ui/SylloLogo'
import ThemeToggle from '@/components/ui/ThemeToggle'
import { ChevronLeft } from 'lucide-react'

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
  '/solve': 'Live Solve',
  '/developer': 'Developer API',
}

export default function MobileHeader() {
  const pathname = usePathname()
  const router = useRouter()
  const [initials, setInitials] = useState('?')
  const showBack = pathname !== '/dashboard'

  useEffect(() => {
    const cached = sessionStorage.getItem('syllo_initials')
    if (cached) { setInitials(cached); return }
    const supabase = createClient()
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user) return
      Promise.resolve(supabase.from('student_profiles').select('full_name').eq('user_id', user.id).single()).then(({ data }) => {
        const n = data?.full_name || user.email || ''
        const parts = n.split(' ').filter(Boolean)
        let computed = '?'
        if (parts.length >= 2) computed = (parts[0][0] + parts[1][0]).toUpperCase()
        else if (parts[0]) computed = parts[0].slice(0, 2).toUpperCase()
        setInitials(computed)
        sessionStorage.setItem('syllo_initials', computed)
      }).catch(() => {})
    }).catch(() => {})
  }, [])

  let title = 'Syllo'
  for (const [route, label] of Object.entries(pageTitles)) {
    if (pathname === route || pathname.startsWith(route + '/')) { title = label; break }
  }

  return (
    <header
      className="lg:hidden fixed top-0 left-0 right-0 z-50"
      style={{
        background: 'var(--bg)',
        borderBottom: '1px solid var(--border)',
        paddingTop: 'env(safe-area-inset-top, 0px)',
      }}
    >
      {/* Content row — always 56px tall, sits below the status bar */}
      <div className="h-14 flex items-center px-4 gap-3 relative">

        {/* Back button + Logo */}
        {showBack ? (
          <button
            aria-label="Go back"
            onClick={() => {
              // If there's browser history, go back; otherwise go to dashboard
              if (window.history.length > 1) {
                router.back()
              } else {
                router.push('/dashboard')
              }
            }}
            className="shrink-0 w-11 h-11 flex items-center justify-center -ml-2 rounded-xl active:bg-white/10 transition-colors"
          >
            <ChevronLeft size={22} style={{ color: 'var(--fg-dim)' }} />
          </button>
        ) : (
          <Link href="/dashboard" className="shrink-0">
            <SylloMark size={28} />
          </Link>
        )}

        {/* Title */}
        <span className="absolute left-1/2 -translate-x-1/2 text-[13px] font-bold text-white/90 tracking-tight">
          {title}
        </span>

        {/* Right: theme toggle + avatar */}
        <div className="ml-auto flex items-center gap-1">
          <ThemeToggle />
          <Link href="/settings"
            className="w-10 h-10 rounded-full flex items-center justify-center text-[11px] font-black text-white shrink-0"
            style={{ background: 'linear-gradient(135deg,#6366f1,#4f46e5)', boxShadow: '0 2px 12px rgba(99,102,241,0.35)' }}>
            {initials}
          </Link>
        </div>
      </div>
    </header>
  )
}
