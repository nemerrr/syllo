'use client'

import { useEffect, useState } from 'react'
import { Zap } from 'lucide-react'

interface Credits {
  used: number
  limit: number
  plan: string
  remaining: number
}

export default function CreditsDisplay() {
  const [credits, setCredits] = useState<Credits | null>(null)

  useEffect(() => {
    fetch('/api/ai/credits')
      .then(r => r.ok ? r.json() : null)
      .then(d => d && setCredits(d))
      .catch(() => {})
  }, [])

  if (!credits) return null

  const pct = Math.round((credits.remaining / credits.limit) * 100)
  const low = credits.remaining <= 3
  const color = low ? '#f87171' : credits.plan === 'plus' ? '#818cf8' : '#6b7280'

  return (
    <div className="mx-2.5 mb-2 px-3 py-2 rounded-xl" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.05)' }}>
      <div className="flex items-center justify-between mb-1.5">
        <div className="flex items-center gap-1.5">
          <Zap size={10} style={{ color }} />
          <span className="text-[10px] font-medium" style={{ color: 'rgba(255,255,255,0.4)' }}>
            AI Credits
          </span>
        </div>
        <span className="text-[10px] font-semibold" style={{ color }}>
          {credits.remaining}/{credits.limit}
        </span>
      </div>
      <div className="w-full h-1 rounded-full" style={{ background: 'rgba(255,255,255,0.06)' }}>
        <div
          className="h-1 rounded-full transition-all duration-300"
          style={{ width: `${pct}%`, background: color }}
        />
      </div>
      {credits.plan === 'free' && (
        <a href="/settings?upgrade=1" className="mt-2 w-full flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-[10px] font-semibold transition-all"
          style={{ background: 'rgba(99,102,241,0.12)', border: '1px solid rgba(99,102,241,0.2)', color: '#818cf8' }}>
          <Zap size={9} />
          {low ? 'Out of credits — ' : ''}Upgrade to Plus · 150/day
        </a>
      )}
    </div>
  )
}
