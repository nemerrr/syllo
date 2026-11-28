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
  const [upgrading, setUpgrading] = useState(false)

  useEffect(() => {
    fetch('/api/ai/credits')
      .then(r => r.ok ? r.json() : null)
      .then(d => d && setCredits(d))
      .catch(() => {})
  }, [])

  async function handleUpgrade() {
    if (upgrading) return
    setUpgrading(true)
    try {
      const res = await fetch('/api/stripe/checkout', { method: 'POST' })
      if (!res.ok) throw new Error('Checkout failed')
      const data = await res.json()
      if (data.url) {
        window.location.href = data.url
      }
    } catch {
      // Fallback: navigate to settings upgrade section
      window.location.href = '/settings?upgrade=1'
    } finally {
      setUpgrading(false)
    }
  }

  if (!credits) return null

  const isPro = credits.plan === 'pro'
  const pct = isPro ? 100 : Math.round((credits.remaining / credits.limit) * 100)
  const low = !isPro && credits.remaining <= 3
  const color = low ? '#f87171' : isPro ? '#818cf8' : '#6b7280'

  return (
    <div className="mx-2.5 mb-2 px-3 py-2 rounded-xl" style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-sub)' }}>
      <div className="flex items-center justify-between mb-1.5">
        <div className="flex items-center gap-1.5">
          <Zap size={10} style={{ color }} />
          <span className="text-[10px] font-medium" style={{ color: 'var(--fg-dim)' }}>
            AI Credits
          </span>
        </div>
        <span className="text-[10px] font-semibold" style={{ color }}>
          {isPro ? 'Unlimited' : `${credits.remaining}/${credits.limit}`}
        </span>
      </div>
      <div className="w-full h-1 rounded-full" style={{ background: 'var(--bg-surface)' }}>
        <div
          className="h-1 rounded-full transition-all duration-300"
          style={{ width: `${pct}%`, background: color }}
        />
      </div>
      {credits.plan === 'free' && (
        <button
          onClick={handleUpgrade}
          disabled={upgrading}
          className="mt-2 w-full flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-[10px] font-semibold transition-all disabled:opacity-60"
          style={{ background: 'rgba(99,102,241,0.12)', border: '1px solid rgba(99,102,241,0.2)', color: '#818cf8' }}
        >
          <Zap size={9} />
          {upgrading ? 'Redirecting...' : low ? 'Out of credits — Get Pro · $20/mo' : 'Get Pro — $20/mo · Unlimited'}
        </button>
      )}
    </div>
  )
}
