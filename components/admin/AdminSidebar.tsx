'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LayoutDashboard, Users, FileText, Settings, GraduationCap, Menu, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useState } from 'react'

const items = [
  { href: '/admin', label: 'Overview', icon: LayoutDashboard },
  { href: '/admin/users', label: 'Students', icon: Users },
  { href: '/admin/documents', label: 'Documents', icon: FileText },
  { href: '/admin/settings', label: 'Settings', icon: Settings },
]

export default function AdminSidebar() {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)

  return (
    <>
      {/* Mobile toggle */}
      <button
        onClick={() => setOpen(v => !v)}
        aria-label={open ? 'Close menu' : 'Open menu'}
        className="fixed top-4 left-4 z-[60] md:hidden w-10 h-10 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-400 active:scale-95 transition-transform"
      >
        {open ? <X size={18} /> : <Menu size={18} />}
      </button>

      {/* Overlay */}
      {open && (
        <div className="fixed inset-0 z-[55] bg-black/60 md:hidden" onClick={() => setOpen(false)} onKeyDown={e => { if (e.key === 'Escape') setOpen(false) }} tabIndex={-1} ref={(el: HTMLDivElement | null) => el?.focus()} />
      )}

      {/* Sidebar */}
      <aside className={cn(
        'fixed left-0 top-0 h-full w-56 bg-zinc-950 border-r border-zinc-800/50 flex flex-col z-[56] transition-transform duration-200',
        open ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
      )}>
        <div className="p-5 border-b border-zinc-800/50">
          <Link href="/admin" className="flex items-center gap-2" onClick={() => setOpen(false)}>
            <div className="w-6 h-6 bg-red-500 rounded flex items-center justify-center">
              <GraduationCap size={13} className="text-white" />
            </div>
            <div>
              <div className="text-sm font-bold text-zinc-100">Syllo</div>
              <div className="text-[10px] text-red-400 font-medium uppercase tracking-wider">Admin</div>
            </div>
          </Link>
        </div>

        <nav className="flex-1 p-3 space-y-0.5">
          {items.map(({ href, label, icon: Icon }) => {
            const active = pathname === href
            return (
              <Link key={href} href={href} onClick={() => setOpen(false)} className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors min-h-[44px]',
                active ? 'bg-zinc-800 text-zinc-100' : 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-900'
              )}>
                <Icon size={15} />
                {label}
              </Link>
            )
          })}
        </nav>

        <div className="p-3 border-t border-zinc-800/50">
          <Link href="/dashboard" onClick={() => setOpen(false)} className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs text-zinc-600 hover:text-zinc-400 transition-colors min-h-[44px]">
            ← Back to App
          </Link>
        </div>
      </aside>
    </>
  )
}
