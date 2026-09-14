'use client'

import { Avatar } from '@/components/ui/avatar'

interface HeaderProps {
  title: string
  subtitle?: string
  userName?: string
  action?: React.ReactNode
}

export default function Header({ title, subtitle, userName, action }: HeaderProps) {
  return (
    <div className="flex items-center justify-between px-6 py-5 border-b border-zinc-800/50">
      <div>
        <h1 className="text-xl font-bold text-zinc-100">{title}</h1>
        {subtitle && <p className="text-sm text-zinc-500 mt-0.5">{subtitle}</p>}
      </div>
      <div className="flex items-center gap-3">
        {action}
        {userName && <Avatar name={userName} size="sm" />}
      </div>
    </div>
  )
}
