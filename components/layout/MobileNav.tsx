'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LayoutDashboard, BookOpen, Sparkles, Brain, TrendingUp } from 'lucide-react'
import { cn } from '@/lib/utils'

const items = [
  { href: '/dashboard', label: 'Home', icon: LayoutDashboard },
  { href: '/courses', label: 'Courses', icon: BookOpen },
  { href: '/tools', label: 'Tools', icon: Sparkles },
  { href: '/ai', label: 'AI', icon: Brain },
  { href: '/progress', label: 'Progress', icon: TrendingUp },
]

export default function MobileNav() {
  const pathname = usePathname()

  return (
    <nav className="fixed bottom-0 left-0 right-0 flex lg:hidden z-50"
      style={{ background: '#09090f', borderTop: '1px solid rgba(255,255,255,0.07)', paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}>
      {items.map(({ href, label, icon: Icon }) => {
        const active = pathname === href || pathname.startsWith(href + '/')
        return (
          <Link key={href} href={href} className="flex-1 flex flex-col items-center py-2.5 gap-1 relative select-none active:scale-90 transition-transform duration-150">
            {active && (
              <div
                className="absolute inset-x-2 inset-y-1 rounded-xl transition-all duration-300"
                style={{ background: 'rgba(99,102,241,0.1)' }}
              />
            )}
            <div className="w-10 h-7 flex items-center justify-center relative z-10">
              <Icon
                size={19}
                strokeWidth={active ? 2.3 : 1.7}
                className={cn('transition-colors duration-150', active ? 'text-indigo-400' : 'text-white/30')}
              />
            </div>
            <span className={cn('text-[10px] font-semibold relative z-10 transition-colors truncate w-full text-center px-0.5', active ? 'text-indigo-400' : 'text-white/25')}>
              {label}
            </span>
          </Link>
        )
      })}
    </nav>
  )
}
