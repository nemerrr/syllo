'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Menu, X } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

export default function LandingMobileMenu() {
  const [open, setOpen] = useState(false)
  const [isLoggedIn, setIsLoggedIn] = useState(false)

  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getSession().then(({ data: { session } }) => {
      setIsLoggedIn(!!session)
    })
  }, [])

  return (
    <div className="sm:hidden">
      <button
        onClick={() => setOpen(v => !v)}
        aria-label={open ? 'Close menu' : 'Open menu'}
        className="w-10 h-10 flex items-center justify-center rounded-xl transition-colors"
        style={{ color: 'var(--fg-dim)' }}
      >
        {open ? <X size={20} /> : <Menu size={20} />}
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40 bg-black/50" onClick={() => setOpen(false)} onKeyDown={e => { if (e.key === 'Escape') setOpen(false) }} tabIndex={-1} ref={(el: HTMLDivElement | null) => el?.focus()} />
          <div
            className="absolute top-full right-0 mt-2 w-56 rounded-2xl border p-2 z-50 shadow-2xl"
            style={{ background: 'var(--bg-card)', borderColor: 'var(--border)' }}
          >
            <a
              href="#how-it-works"
              onClick={() => setOpen(false)}
              className="block px-4 py-3 rounded-xl text-sm font-medium transition-colors"
              style={{ color: 'var(--fg-dim)' }}
            >
              How it works
            </a>
            <a
              href="#pricing"
              onClick={() => setOpen(false)}
              className="block px-4 py-3 rounded-xl text-sm font-medium transition-colors"
              style={{ color: 'var(--fg-dim)' }}
            >
              Pricing
            </a>
            <div className="my-1 mx-3 border-t" style={{ borderColor: 'var(--border)' }} />
            {isLoggedIn ? (
              <Link
                href="/dashboard"
                onClick={() => setOpen(false)}
                className="block mx-2 mt-1 px-4 py-2.5 rounded-xl text-sm font-bold text-center text-white bg-indigo-500 transition-colors"
              >
                Dashboard
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  onClick={() => setOpen(false)}
                  className="block px-4 py-3 rounded-xl text-sm font-medium transition-colors"
                  style={{ color: 'var(--fg-dim)' }}
                >
                  Sign in
                </Link>
                <Link
                  href="/signup"
                  onClick={() => setOpen(false)}
                  className="block mx-2 mt-1 px-4 py-2.5 rounded-xl text-sm font-bold text-center text-white bg-indigo-500 transition-colors"
                >
                  Get started free
                </Link>
              </>
            )}
          </div>
        </>
      )}
    </div>
  )
}
