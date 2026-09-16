'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LayoutDashboard, BookOpen, Sparkles, Brain, TrendingUp } from 'lucide-react'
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
    <nav className="fixed bottom-0 left-0 right-0 bg-zinc-950 border-t border-zinc-800/50 flex lg:hidden z-50 safe-area-pb">
      {items.map(({ href, label, icon: Icon, highlight }) => {
        const active = pathname === href || pathname.startsWith(href + '/')
        return (
          <Link key={href} href={href} className="flex-1 flex flex-col items-center py-3 gap-1 transition-colors relative">
            <Icon size={22} className={active ? 'text-indigo-400' : highlight ? 'text-indigo-400/70' : 'text-zinc-600'} />
            {highlight && !active && (
              <span className="absolute top-2 right-[calc(50%-16px)] w-1.5 h-1.5 bg-indigo-400 rounded-full" />
            )}
            <span className={cn('text-[10px] font-medium', active ? 'text-indigo-400' : highlight ? 'text-indigo-400/70' : 'text-zinc-600')}>{label}</span>
          </Link>
        )
      })}
    </nav>
  )
}
