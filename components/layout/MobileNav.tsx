'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LayoutDashboard, BookOpen, Sparkles, Brain, TrendingUp } from 'lucide-react'
import { motion } from 'framer-motion'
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
      style={{ background: 'rgba(9,9,15,0.99)', borderTop: '1px solid rgba(255,255,255,0.06)', paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}>
      {items.map(({ href, label, icon: Icon }) => {
        const active = pathname === href || pathname.startsWith(href + '/')
        return (
          <Link key={href} href={href} className="flex-1 flex flex-col items-center py-2.5 gap-1 relative select-none">
            {active && (
              <motion.div
                layoutId="mobile-nav-bg"
                className="absolute inset-x-2 inset-y-1 rounded-xl"
                style={{ background: 'rgba(99,102,241,0.1)' }}
                transition={{ type: 'spring', bounce: 0.25, duration: 0.35 }}
              />
            )}
            <motion.div
              whileTap={{ scale: 0.8 }}
              transition={{ type: 'spring', bounce: 0, duration: 0.18 }}
              className="w-10 h-7 flex items-center justify-center relative z-10"
            >
              <Icon
                size={19}
                strokeWidth={active ? 2.3 : 1.7}
                className={active ? 'text-indigo-400' : 'text-white/30'}
              />
            </motion.div>
            <span className={cn('text-[10px] font-semibold relative z-10 transition-colors', active ? 'text-indigo-400' : 'text-white/25')}>
              {label}
            </span>
          </Link>
        )
      })}
    </nav>
  )
}
