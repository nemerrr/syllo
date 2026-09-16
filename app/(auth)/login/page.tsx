'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [resetMode, setResetMode] = useState(false)
  const [resetSent, setResetSent] = useState(false)
  const [resetLoading, setResetLoading] = useState(false)

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    const supabase = createClient()
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) { setError(error.message); setLoading(false) }
    else { router.push('/dashboard'); router.refresh(); setLoading(false) }
  }

  async function handleReset(e: React.FormEvent) {
    e.preventDefault()
    setResetLoading(true)
    setError('')
    const supabase = createClient()
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    })
    if (error) { setError(error.message); setResetLoading(false) }
    else { setResetSent(true); setResetLoading(false) }
  }

  return (
    <div className="min-h-screen bg-[#030305] flex flex-col items-center justify-center p-5">
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-[-20%] left-[20%] w-[500px] h-[500px] rounded-full bg-indigo-600/8 blur-[120px]" />
      </div>

      <Link href="/" className="flex items-center gap-2.5 mb-10 relative">
        <div className="w-9 h-9 bg-indigo-500 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-500/30">
          <svg width="18" height="18" viewBox="0 0 32 32" fill="none">
            <path d="M8 20L16 8L24 20" stroke="white" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M11 17h10" stroke="white" strokeWidth="3" strokeLinecap="round"/>
            <circle cx="16" cy="25" r="2.5" fill="white"/>
          </svg>
        </div>
        <span className="font-black text-white text-xl tracking-tight">Syllo</span>
      </Link>

      <div className="relative w-full max-w-sm">
        <div className="absolute inset-0 bg-indigo-500/5 blur-2xl rounded-3xl" />
        <div className="relative bg-white/[0.04] border border-white/10 rounded-2xl p-8 backdrop-blur-sm">

          {resetMode ? (
            resetSent ? (
              <div className="text-center py-4">
                <div className="w-14 h-14 bg-indigo-500/10 border border-indigo-500/20 rounded-2xl flex items-center justify-center mx-auto mb-4 text-2xl">📧</div>
                <h2 className="text-xl font-black text-white mb-2">Check your email</h2>
                <p className="text-white/40 text-sm leading-relaxed mb-4">
                  We sent a password reset link to<br />
                  <span className="text-indigo-300 font-medium">{email}</span>
                </p>
                <button
                  onClick={() => { setResetMode(false); setResetSent(false) }}
                  className="text-sm text-indigo-400 hover:text-indigo-300 font-semibold"
                >
                  ← Back to sign in
                </button>
              </div>
            ) : (
              <>
                <h1 className="text-2xl font-black text-white mb-1">Reset password</h1>
                <p className="text-white/40 text-sm mb-7">We&apos;ll send you a reset link</p>

                {error && (
                  <div className="bg-red-500/10 border border-red-500/20 rounded-lg px-4 py-3 text-sm text-red-400 mb-5">
                    {error}
                  </div>
                )}

                <form onSubmit={handleReset} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-white/40 mb-1.5 uppercase tracking-wide">Email</label>
                    <input
                      type="email"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      placeholder="you@university.edu"
                      required
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder:text-white/20 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={resetLoading}
                    className="w-full bg-indigo-500 hover:bg-indigo-400 disabled:opacity-60 text-white py-3 rounded-xl font-bold text-sm transition-colors mt-2 shadow-lg shadow-indigo-500/25"
                  >
                    {resetLoading ? 'Sending...' : 'Send reset link'}
                  </button>
                </form>

                <p className="text-center text-sm text-white/30 mt-6">
                  <button onClick={() => { setResetMode(false); setError('') }} className="text-indigo-400 hover:text-indigo-300 font-semibold">
                    ← Back to sign in
                  </button>
                </p>
              </>
            )
          ) : (
            <>
              <h1 className="text-2xl font-black text-white mb-1">Welcome back</h1>
              <p className="text-white/40 text-sm mb-7">Sign in to your Syllo account</p>

              {error && (
                <div className="bg-red-500/10 border border-red-500/20 rounded-lg px-4 py-3 text-sm text-red-400 mb-5">
                  {error}
                </div>
              )}

              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-white/40 mb-1.5 uppercase tracking-wide">Email</label>
                  <input
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="you@university.edu"
                    required
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder:text-white/20 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-semibold text-white/40 uppercase tracking-wide">Password</label>
                    <button
                      type="button"
                      onClick={() => { setResetMode(true); setError('') }}
                      className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <input
                    type="password"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder:text-white/20 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-indigo-500 hover:bg-indigo-400 disabled:opacity-60 text-white py-3 rounded-xl font-bold text-sm transition-colors mt-2 shadow-lg shadow-indigo-500/25"
                >
                  {loading ? 'Signing in...' : 'Sign In'}
                </button>
              </form>

              <p className="text-center text-sm text-white/30 mt-6">
                No account?{' '}
                <Link href="/signup" className="text-indigo-400 hover:text-indigo-300 font-semibold">Create one free</Link>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
