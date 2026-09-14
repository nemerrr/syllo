'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LayoutDashboard, BookOpen, Zap, Brain, TrendingUp } from 'lucide-react'
import { cn } from '@/lib/utils'

const items = [
  { href: '/dashboard', label: 'Home', icon: LayoutDashboard },
  { href: '/courses', label: 'Courses', icon: BookOpen },
  { href: '/planner', label: 'Planner', icon: Zap },
  { href: '/ai', label: 'AI', icon: Brain },
  { href: '/progress', label: 'Progress', icon: TrendingUp },
]

export default function MobileNav() {
  const pathname = usePathname()
  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white dark:bg-zinc-950 border-t border-zinc-200 dark:border-zinc-800/50 flex lg:hidden z-50 safe-area-pb">
      {items.map(({ href, label, icon: Icon }) => {
        const active = pathname === href || pathname.startsWith(href + '/')
        return (
          <Link key={href} href={href} className="flex-1 flex flex-col items-center py-3 gap-1 transition-colors">
            <Icon size={22} className={active ? 'text-indigo-500' : 'text-zinc-400 dark:text-zinc-600'} />
            <span className={cn('text-[10px] font-medium', active ? 'text-indigo-500' : 'text-zinc-400 dark:text-zinc-600')}>{label}</span>
          </Link>
        )
      })}
    </nav>
  )
}
