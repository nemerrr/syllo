'use client'

import Link from 'next/link'
import NextImage from 'next/image'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import {
  LayoutDashboard, BookOpen, Sparkles,
  Calendar, Brain, Settings, LogOut, Lightbulb,
  ClipboardList, BarChart3, Code2
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { SylloMark } from '@/components/ui/SylloLogo'
import { createClient } from '@/lib/supabase/client'
import { getUniversityLogoUrl, getUniversityShortName, getUniversityFromEmail } from '@/lib/universities'
import CreditsDisplay from '@/components/ui/CreditsDisplay'

const navItems = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/courses', label: 'Courses', icon: BookOpen },
  { href: '/ai', label: 'AI Tutor', icon: Brain },
  { href: '/tools', label: 'Study Tools', icon: Sparkles },
  { href: '/solve', label: 'Live Solve', icon: Lightbulb },
  { href: '/calendar', label: 'Calendar', icon: Calendar },
  { href: '/planner', label: 'Planner', icon: ClipboardList },
  { href: '/progress', label: 'Progress', icon: BarChart3 },
  { href: '/developer', label: 'Developer API', icon: Code2 },
]

export default function Sidebar() {
  const pathname = usePathname()
  const [initials, setInitials] = useState('?')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [university, setUniversity] = useState('')
  const [logoUrl, setLogoUrl] = useState<string | null>(null)
  const [fallbackLogoUrl, setFallbackLogoUrl] = useState<string | null>(null)
  const [logoLoaded, setLogoLoaded] = useState(false)
  const [logoError, setLogoError] = useState(false)

  useEffect(() => {
    // Use session cache but refresh if stale (> 5 min)
    const cached = sessionStorage.getItem('syllo_sidebar')
    const cacheTime = sessionStorage.getItem('syllo_sidebar_ts')
    const isFresh = cacheTime && Date.now() - parseInt(cacheTime) < 5 * 60 * 1000
    if (cached && isFresh) {
      try {
        const d = JSON.parse(cached)
        setName(d.name); setEmail(d.email); setInitials(d.initials)
        setUniversity(d.university); setLogoUrl(d.logoUrl); setFallbackLogoUrl(d.fallbackLogoUrl)
        return
      } catch {}
    }

    const supabase = createClient()
    // Run auth + profile in parallel via getSession (no extra round trip)
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user) return
      const emailVal = user.email || ''
      setEmail(emailVal)

      Promise.resolve(supabase.from('student_profiles').select('full_name, university').eq('user_id', user.id).single()).then(({ data }) => {
        const n = data?.full_name || emailVal || ''
        const nameVal = data?.full_name || ''
        setName(nameVal)
        const parts = n.split(' ').filter(Boolean)
        let initialsVal = '?'
        if (parts.length >= 2) initialsVal = (parts[0][0] + parts[1][0]).toUpperCase()
        else if (parts[0]) initialsVal = parts[0].slice(0, 2).toUpperCase()
        setInitials(initialsVal)

        const profileUni = data?.university || ''
        let uniVal = '', logoVal: string | null = null, fallbackVal: string | null = null
        if (profileUni) {
          uniVal = profileUni
          logoVal = getUniversityLogoUrl(profileUni)
          const uni = getUniversityFromEmail(emailVal) || { domain: logoVal?.split('/').pop() || '' }
          if (uni.domain) fallbackVal = `https://www.google.com/s2/favicons?domain=${uni.domain}&sz=128`
        } else {
          const detected = getUniversityFromEmail(emailVal)
          if (detected) {
            uniVal = detected.name
            logoVal = `https://logo.clearbit.com/${detected.domain}`
            fallbackVal = `https://www.google.com/s2/favicons?domain=${detected.domain}&sz=128`
          }
        }
        setUniversity(uniVal); setLogoUrl(logoVal); setFallbackLogoUrl(fallbackVal)

        // Cache for this browser session
        sessionStorage.setItem('syllo_sidebar', JSON.stringify({
          name: nameVal, email: emailVal, initials: initialsVal,
          university: uniVal, logoUrl: logoVal, fallbackLogoUrl: fallbackVal,
        }))
        sessionStorage.setItem('syllo_sidebar_ts', Date.now().toString())
      }).catch(() => {})
    }).catch(() => {})
  }, [])

  async function signOut() {
    const supabase = createClient()
    await supabase.auth.signOut()
    window.location.href = '/login'
  }

  const shortName = getUniversityShortName(university)

  return (
    <aside className="fixed left-0 top-0 h-full w-60 flex flex-col z-40"
      style={{ background: 'var(--bg)', borderRight: '1px solid var(--border)' }}>

      {/* Logo */}
      <div className="px-5 pt-5 pb-4" style={{ borderBottom: '1px solid var(--border-sub)' }}>
        <Link href="/dashboard" className="flex items-center gap-2.5">
          <SylloMark size={30} />
          <div>
            <div className="text-[15px] font-black text-white tracking-tight leading-none">Syllo</div>
            <div className="text-[10px] font-semibold tracking-[0.2em] uppercase mt-0.5" style={{ color: 'var(--fg-faint)' }}>Academic OS</div>
          </div>
        </Link>
      </div>

      {/* University badge */}
      {university && (
        <div className="mx-2.5 mt-3 flex items-center gap-2.5 px-3 py-2 rounded-xl"
          style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)' }}>
          {(logoUrl || fallbackLogoUrl) && !logoError ? (
            <div className="w-7 h-7 rounded-lg overflow-hidden shrink-0 flex items-center justify-center"
              style={{ background: '#fff' }}>
              <NextImage
                src={logoUrl || fallbackLogoUrl!}
                alt={shortName || university}
                width={24}
                height={24}
                className={`w-6 h-6 object-contain transition-opacity duration-300 ${logoLoaded ? 'opacity-100' : 'opacity-0'}`}
                onLoad={() => setLogoLoaded(true)}
                onError={() => {
                  // If primary (Clearbit) failed, try Google favicon fallback
                  if (logoUrl && fallbackLogoUrl) {
                    setLogoUrl(fallbackLogoUrl)
                    setFallbackLogoUrl(null)
                    setLogoLoaded(false)
                  } else {
                    setLogoError(true)
                  }
                }}
                unoptimized
              />
              {!logoLoaded && !logoError && (
                <div className="w-6 h-6 absolute rounded bg-zinc-700 animate-pulse" />
              )}
            </div>
          ) : (
            <div className="w-7 h-7 rounded-lg shrink-0 flex items-center justify-center text-[10px] font-black text-white"
              style={{ background: 'rgba(99,102,241,0.2)', border: '1px solid rgba(99,102,241,0.3)' }}>
              {(shortName || university.slice(0, 3)).toUpperCase()}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="text-[11px] font-semibold truncate" style={{ color: 'var(--fg-med)' }}>
              {shortName || university}
            </div>
            {shortName && (
              <div className="text-[10px] truncate mt-0.5" style={{ color: 'var(--fg-faint)' }}>
                {university}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Nav */}
      <nav className="flex-1 px-2.5 py-3 space-y-px overflow-y-auto">
        {navItems.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(href + '/')
          return (
            <Link
              key={href}
              href={href}
              prefetch={false}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] font-medium transition-all duration-150',
                active ? 'text-white' : 'hover:text-white'
              )}
              style={active ? {
                background: 'var(--accent-bg)',
                border: '1px solid var(--accent-border)',
                color: 'var(--fg)',
              } : {
                border: '1px solid transparent',
                color: 'var(--fg-dim)',
              }}
            >
              <Icon size={15} className={active ? 'text-indigo-400' : ''} strokeWidth={active ? 2.2 : 1.8} />
              {label}
            </Link>
          )
        })}
      </nav>

      {/* Bottom: user + settings */}
      <div className="px-2.5 pb-4 space-y-px" style={{ borderTop: '1px solid var(--border-sub)', paddingTop: '12px' }}>
        <CreditsDisplay />
        <Link href="/settings"
          className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] font-medium transition-all duration-150"
          style={pathname === '/settings'
            ? { background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.15)', color: '#818cf8' }
            : { border: '1px solid transparent', color: 'var(--fg-dim)' }
          }
          onMouseEnter={e => { if (pathname !== '/settings') e.currentTarget.style.color = 'var(--fg-med)' }}
          onMouseLeave={e => { if (pathname !== '/settings') e.currentTarget.style.color = 'var(--fg-dim)' }}>
          <Settings size={15} strokeWidth={1.8} />
          Settings
        </Link>
        <button onClick={signOut}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] font-medium transition-all duration-150"
          style={{ border: '1px solid transparent', color: 'var(--fg-dim)' }}
          onMouseEnter={e => (e.currentTarget.style.color = '#f87171')}
          onMouseLeave={e => (e.currentTarget.style.color = 'var(--fg-dim)')}>
          <LogOut size={15} strokeWidth={1.8} />
          Sign out
        </button>

        {/* User pill */}
        <div className="mt-2 flex items-center gap-3 px-3 py-2.5 rounded-xl"
          style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)' }}>
          <div className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 text-[11px] font-black text-white"
            style={{ background: 'linear-gradient(135deg,#6366f1,#4f46e5)', boxShadow: '0 2px 8px rgba(99,102,241,0.3)' }}>
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[12px] font-semibold text-white/80 truncate leading-none">{name || 'Student'}</div>
            <div className="text-[10px] truncate mt-0.5" style={{ color: 'var(--fg-faint)' }}>{email}</div>
          </div>
        </div>
      </div>
    </aside>
  )
}
