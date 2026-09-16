'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { GraduationCap, Settings } from 'lucide-react'

const pageTitles: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/courses': 'Courses',
  '/schedule': 'My Schedule',
  '/tools': 'Study Tools',
  '/planner': 'Planner',
  '/calendar': 'Calendar',
  '/ai': 'AI Tutor',
  '/progress': 'Progress',
  '/settings': 'Settings',
}

export default function MobileHeader() {
  const pathname = usePathname()

  // Match route
  let title = 'Syllo'
  for (const [route, label] of Object.entries(pageTitles)) {
    if (pathname === route || pathname.startsWith(route + '/')) {
      title = label
      break
    }
  }

  const isAI = pathname.startsWith('/ai')

  return (
    <header className="lg:hidden fixed top-0 left-0 right-0 z-50 h-14 bg-zinc-950 border-b border-zinc-800/60 flex items-center px-4">
      {/* Logo */}
      <Link href="/dashboard" className="flex items-center gap-2 mr-auto">
        <div className="w-7 h-7 bg-indigo-500 rounded-lg flex items-center justify-center shadow shadow-indigo-500/30">
          <GraduationCap size={14} className="text-white" />
        </div>
        <span className="text-sm font-black text-zinc-100 tracking-tight">Syllo</span>
      </Link>

      {/* Page title */}
      {!isAI && (
        <span className="absolute left-1/2 -translate-x-1/2 text-sm font-semibold text-zinc-100">
          {title}
        </span>
      )}

      {/* Settings */}
      <Link href="/settings" className="ml-auto w-8 h-8 bg-zinc-800 rounded-full flex items-center justify-center">
        <Settings size={15} className="text-zinc-400" />
      </Link>
    </header>
  )
}
