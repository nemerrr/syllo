'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LayoutDashboard, BookOpen, Sparkles, Brain, TrendingUp } from 'lucide-react'
import { motion } from 'framer-motion'
import { cn } from '@/lib/utils'

const items = [
  { href: '/dashboard', label: 'Home', icon: LayoutDashboard },
  { href: '/courses', label: 'Courses', icon: BookOpen },
  { href: '/tools', label: 'Tools', icon: Sparkles, highlight: true },
  { href: '/ai', label: 'AI Tutor', icon: Brain },
  { href: '/progress', label: 'Progress', icon: TrendingUp },
]

export default function MobileNav() {
  const pathname = usePathname()
  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-zinc-950 border-t border-zinc-800/50 flex lg:hidden z-50 pb-safe">
      {items.map(({ href, label, icon: Icon, highlight }) => {
        const active = pathname === href || pathname.startsWith(href + '/')
        return (
          <Link
            key={href}
            href={href}
            className="flex-1 flex flex-col items-center pt-2.5 pb-2.5 gap-1 relative select-none"
          >
            {/* Active top indicator */}
            {active && (
              <motion.span
                layoutId="nav-indicator"
                className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-[2px] bg-indigo-400 rounded-full"
                transition={{ type: 'spring', bounce: 0.3, duration: 0.4 }}
              />
            )}

            {/* Icon with spring press */}
            <motion.div
              whileTap={{ scale: 0.82 }}
              transition={{ type: 'spring', bounce: 0, duration: 0.2 }}
              className={cn(
                'w-10 h-7 flex items-center justify-center rounded-lg transition-colors',
                active ? 'bg-indigo-500/10' : 'bg-transparent'
              )}
            >
              <Icon
                size={20}
                strokeWidth={active ? 2.2 : 1.8}
                className={cn(
                  'transition-colors',
                  active ? 'text-indigo-400' : highlight ? 'text-indigo-400/50' : 'text-zinc-500'
                )}
              />
              {highlight && !active && (
                <span className="absolute top-2 right-[calc(50%-12px)] w-1.5 h-1.5 bg-indigo-400 rounded-full" />
              )}
            </motion.div>

            <span className={cn(
              'text-[10px] font-semibold tracking-wide transition-colors',
              active ? 'text-indigo-400' : highlight ? 'text-indigo-400/50' : 'text-zinc-600'
            )}>
              {label}
            </span>
          </Link>
        )
      })}
    </nav>
  )
}
