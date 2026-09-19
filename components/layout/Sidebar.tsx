'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import {
  LayoutDashboard, BookOpen, CalendarDays, Sparkles,
  Zap, Calendar, Brain, TrendingUp, Settings, LogOut, Code2
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { SylloMark } from '@/components/ui/SylloLogo'
import { createClient } from '@/lib/supabase/client'

const navItems = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/courses', label: 'Courses', icon: BookOpen },
  { href: '/schedule', label: 'Schedule', icon: CalendarDays },
  { href: '/tools', label: 'Study Tools', icon: Sparkles },
  { href: '/planner', label: 'Planner', icon: Zap },
  { href: '/calendar', label: 'Calendar', icon: Calendar },
  { href: '/ai', label: 'AI Tutor', icon: Brain },
  { href: '/progress', label: 'Progress', icon: TrendingUp },
  { href: '/developer', label: 'Developer API', icon: Code2 },
]

export default function Sidebar() {
  const pathname = usePathname()
  const [initials, setInitials] = useState('?')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')

  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user) return
      setEmail(user.email || '')
      supabase.from('student_profiles').select('full_name').eq('user_id', user.id).single().then(({ data }) => {
        const n = data?.full_name || user.email || ''
        setName(data?.full_name || '')
        const parts = n.split(' ').filter(Boolean)
        if (parts.length >= 2) setInitials((parts[0][0] + parts[1][0]).toUpperCase())
        else if (parts[0]) setInitials(parts[0].slice(0, 2).toUpperCase())
      })
    })
  }, [])

  async function signOut() {
    const supabase = createClient()
    await supabase.auth.signOut()
    window.location.href = '/login'
  }

  return (
    <aside className="fixed left-0 top-0 h-full w-60 flex flex-col z-40"
      style={{ background: '#09090f', borderRight: '1px solid rgba(255,255,255,0.05)' }}>

      {/* Logo */}
      <div className="px-5 pt-5 pb-4" style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
        <Link href="/dashboard" className="flex items-center gap-2.5">
          <SylloMark size={30} />
          <div>
            <div className="text-[15px] font-black text-white tracking-tight leading-none">Syllo</div>
            <div className="text-[9px] font-semibold tracking-[0.2em] uppercase mt-0.5" style={{ color: 'rgba(255,255,255,0.25)' }}>Academic OS</div>
          </div>
        </Link>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-2.5 py-3 space-y-px overflow-y-auto">
        {navItems.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(href + '/')
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] font-medium transition-all duration-150',
                active
                  ? 'text-white'
                  : 'hover:text-white'
              )}
              style={active ? {
                background: 'rgba(99,102,241,0.12)',
                border: '1px solid rgba(99,102,241,0.2)',
                color: '#fff',
              } : {
                border: '1px solid transparent',
                color: 'rgba(255,255,255,0.4)',
              }}
            >
              <Icon size={15} className={active ? 'text-indigo-400' : ''} strokeWidth={active ? 2.2 : 1.8} />
              {label}
              {href === '/tools' && !active && (
                <span className="ml-auto text-[9px] font-bold px-1.5 py-0.5 rounded-full"
                  style={{ background: 'rgba(99,102,241,0.15)', color: '#818cf8' }}>AI</span>
              )}
            </Link>
          )
        })}
      </nav>

      {/* Bottom: user + settings */}
      <div className="px-2.5 pb-4 space-y-px" style={{ borderTop: '1px solid rgba(255,255,255,0.04)', paddingTop: '12px' }}>
        <Link href="/settings"
          className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] font-medium transition-all duration-150"
          style={{ border: '1px solid transparent', color: 'rgba(255,255,255,0.4)' }}
          onMouseEnter={e => (e.currentTarget.style.color = 'rgba(255,255,255,0.8)')}
          onMouseLeave={e => (e.currentTarget.style.color = 'rgba(255,255,255,0.4)')}>
          <Settings size={15} strokeWidth={1.8} />
          Settings
        </Link>
        <button onClick={signOut}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] font-medium transition-all duration-150"
          style={{ border: '1px solid transparent', color: 'rgba(255,255,255,0.4)' }}
          onMouseEnter={e => (e.currentTarget.style.color = '#f87171')}
          onMouseLeave={e => (e.currentTarget.style.color = 'rgba(255,255,255,0.4)')}>
          <LogOut size={15} strokeWidth={1.8} />
          Sign out
        </button>

        {/* User pill */}
        <div className="mt-2 flex items-center gap-3 px-3 py-2.5 rounded-xl"
          style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.05)' }}>
          <div className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 text-[11px] font-black text-white"
            style={{ background: 'linear-gradient(135deg,#6366f1,#4f46e5)', boxShadow: '0 2px 8px rgba(99,102,241,0.3)' }}>
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[12px] font-semibold text-white/80 truncate leading-none">{name || 'Student'}</div>
            <div className="text-[10px] truncate mt-0.5" style={{ color: 'rgba(255,255,255,0.3)' }}>{email}</div>
          </div>
        </div>
      </div>
    </aside>
  )
}
