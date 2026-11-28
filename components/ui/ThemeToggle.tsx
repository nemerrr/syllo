'use client'

import { useTheme } from 'next-themes'
import { useEffect, useState } from 'react'
import { Moon, Sun, Sunset, Sunrise } from 'lucide-react'

const THEMES = [
  { id: 'dark',         label: 'Dark',         icon: Moon },
  { id: 'light',        label: 'Light',        icon: Sun },
  { id: 'purple-dark',  label: 'Purple Dark',  icon: Sunset },
  { id: 'purple-light', label: 'Purple Light', icon: Sunrise },
]

export default function ThemeToggle() {
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)

  useEffect(() => setMounted(true), [])
  if (!mounted) return <div className="w-11 h-11" />

  const current = THEMES.find(t => t.id === theme) || THEMES[0]
  const Icon = current.icon

  function cycle() {
    const idx = THEMES.findIndex(t => t.id === theme)
    const next = THEMES[(idx + 1) % THEMES.length]
    setTheme(next.id)
  }

  return (
    <button
      onClick={cycle}
      title={`Theme: ${current.label} — click to switch`}
      aria-label={`Switch theme, current: ${current.label}`}
      className="w-11 h-11 flex items-center justify-center rounded-lg transition-all hover:opacity-70 active:scale-90"
      style={{ color: 'var(--fg-dim)' }}
    >
      <Icon size={16} strokeWidth={1.8} />
    </button>
  )
}
