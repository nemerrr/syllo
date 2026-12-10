'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LayoutDashboard, BookOpen, Sparkles, Brain, Lightbulb, Menu, X, Calendar, Settings, ClipboardList, BarChart3, Code2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useState } from 'react'
import { haptic } from '@/lib/haptics'

const mainItems = [
  { href: '/dashboard', label: 'Home', icon: LayoutDashboard },
  { href: '/courses', label: 'Courses', icon: BookOpen },
  { href: '/ai', label: 'AI Tutor', icon: Brain },
  { href: '/solve', label: 'Solve', icon: Lightbulb },
]

const moreItems = [
  { href: '/tools', label: 'Study Tools', icon: Sparkles },
  { href: '/calendar', label: 'Calendar', icon: Calendar },
  { href: '/planner', label: 'Planner', icon: ClipboardList },
  { href: '/progress', label: 'Progress', icon: BarChart3 },
  { href: '/developer', label: 'Developer API', icon: Code2 },
  { href: '/settings', label: 'Settings', icon: Settings },
]

export default function MobileNav() {
  const pathname = usePathname()
  const [showMore, setShowMore] = useState(false)
  const moreActive = moreItems.some(i => pathname === i.href || pathname.startsWith(i.href + '/'))

  return (
    <>
      {/* More menu overlay */}
      {showMore && (
        <div className="fixed inset-0 z-[60] lg:hidden" onClick={() => setShowMore(false)} onKeyDown={e => { if (e.key === 'Escape') setShowMore(false) }}>
          <div className="absolute inset-0 bg-black/60" />
          <div
            className="absolute bottom-[calc(3.5rem+env(safe-area-inset-bottom,0px))] left-3 right-3 rounded-2xl border p-2 grid grid-cols-3 gap-1"
            style={{ background: 'var(--bg-card)', borderColor: 'var(--border)' }}
            onClick={e => e.stopPropagation()}
          >
            {moreItems.map(({ href, label, icon: Icon }: typeof moreItems[number]) => {
              const active = pathname === href || pathname.startsWith(href + '/')
              return (
                <Link
                  key={href}
                  href={href}
                  prefetch={false}
                  onClick={() => setShowMore(false)}
                  className={cn(
                    'flex flex-col items-center gap-1.5 py-4 rounded-xl transition-colors',
                    active ? 'bg-indigo-500/10' : 'active:bg-white/5'
                  )}
                >
                  <Icon size={18} strokeWidth={active ? 2.3 : 1.7} className={active ? 'text-indigo-400' : 'text-white/40'} />
                  <span className={cn('text-[10px] font-semibold', active ? 'text-indigo-400' : 'text-white/50')}>{label}</span>
                </Link>
              )
            })}
          </div>
        </div>
      )}

      {/* Bottom nav bar */}
      <nav className="fixed bottom-0 left-0 right-0 flex lg:hidden z-50"
        style={{ background: 'var(--bg)', borderTop: '1px solid var(--border)', paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}>
        {mainItems.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(href + '/')
          return (
            <Link key={href} href={href} prefetch={false} onClick={() => haptic('light')} className="flex-1 flex flex-col items-center py-2.5 gap-1 relative select-none active:scale-90 transition-transform duration-150">
              {active && (
                <div
                  className="absolute inset-x-2 inset-y-1 rounded-xl transition-all duration-300"
                  style={{ background: 'rgba(99,102,241,0.1)' }}
                />
              )}
              <div className="w-11 h-11 flex items-center justify-center relative z-10">
                <Icon
                  size={19}
                  strokeWidth={active ? 2.3 : 1.7}
                  className={cn('transition-colors duration-150', active ? 'text-indigo-400' : 'text-white/50')}
                />
              </div>
              <span className={cn('text-xs font-semibold relative z-10 transition-colors truncate w-full text-center px-0.5', active ? 'text-indigo-400' : 'text-white/50')}>
                {label}
              </span>
            </Link>
          )
        })}
        {/* More button */}
        <button
          onClick={() => { haptic('light'); setShowMore(v => !v) }}
          aria-label={showMore ? 'Close menu' : 'More options'}
          aria-expanded={showMore}
          className="flex-1 flex flex-col items-center py-2.5 gap-1 relative select-none active:scale-90 transition-transform duration-150"
        >
          {(moreActive || showMore) && (
            <div className="absolute inset-x-2 inset-y-1 rounded-xl transition-all duration-300" style={{ background: 'rgba(99,102,241,0.1)' }} />
          )}
          <div className="w-11 h-9 flex items-center justify-center relative z-10">
            {showMore
              ? <X size={19} strokeWidth={2.3} className="text-indigo-400" />
              : <Menu size={19} strokeWidth={moreActive ? 2.3 : 1.7} className={cn('transition-colors duration-150', moreActive ? 'text-indigo-400' : 'text-white/30')} />
            }
            {moreActive && !showMore && (
              <span className="absolute top-0.5 right-2.5 w-2 h-2 rounded-full bg-indigo-400" />
            )}
          </div>
          <span className={cn('text-xs font-semibold relative z-10 transition-colors truncate w-full text-center px-0.5', moreActive || showMore ? 'text-indigo-400' : 'text-white/50')}>
            More
          </span>
        </button>
      </nav>
    </>
  )
}
