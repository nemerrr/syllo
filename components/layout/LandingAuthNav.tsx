'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'

export default function LandingAuthNav() {
  const [isLoggedIn, setIsLoggedIn] = useState<boolean | null>(null)

  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getSession().then(({ data: { session } }) => {
      setIsLoggedIn(!!session)
    })
  }, [])

  // Show nothing until we know auth state (prevents flash)
  if (isLoggedIn === null) {
    return (
      <>
        <span className="text-sm hidden sm:block px-4 py-2.5" style={{ color: 'var(--fg-dim)', opacity: 0 }}>
          Sign in
        </span>
        <span className="hidden sm:inline-flex bg-indigo-500 text-white px-4 py-2 rounded-xl text-sm font-bold" style={{ opacity: 0 }}>
          Get started
        </span>
      </>
    )
  }

  if (isLoggedIn) {
    return (
      <Link
        href="/dashboard"
        className="hidden sm:inline-flex bg-indigo-500 hover:bg-indigo-400 text-white px-4 py-2 rounded-xl text-sm font-bold transition-all"
      >
        Dashboard
      </Link>
    )
  }

  return (
    <>
      <Link href="/login" className="text-sm hidden sm:block px-4 py-2.5 transition-colors" style={{ color: 'var(--fg-dim)' }}>
        Sign in
      </Link>
      <Link href="/signup" className="hidden sm:inline-flex bg-indigo-500 hover:bg-indigo-400 text-white px-4 py-2 rounded-xl text-sm font-bold transition-all">
        Get started
      </Link>
    </>
  )
}
