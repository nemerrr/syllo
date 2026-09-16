'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export default function SignupPage() {
  const router = useRouter()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [needsConfirm, setNeedsConfirm] = useState(false)

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    const supabase = createClient()
    const { data, error: signupError } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: `${window.location.origin}/dashboard` }
    })
    if (signupError) {
      setError(signupError.message)
      setLoading(false)
      return
    }
    // If session is null, email confirmation is required
    if (!data.session) {
      setNeedsConfirm(true)
      setLoading(false)
      return
    }
    // Session available — save profile, send welcome email, go to dashboard
    if (data.user) {
      await supabase.from('student_profiles').upsert({ user_id: data.user.id, full_name: name })
      fetch('/api/send-welcome', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, name }),
      }).catch(() => {})
    }
    router.push('/dashboard')
    router.refresh()
    setLoading(false)
  }

  return (
    <div className="min-h-screen bg-[#030305] flex flex-col items-center justify-center p-5">
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-[-20%] right-[20%] w-[500px] h-[500px] rounded-full bg-violet-600/8 blur-[120px]" />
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

          {needsConfirm ? (
            <div className="text-center py-4">
              <div className="w-14 h-14 bg-indigo-500/10 border border-indigo-500/20 rounded-2xl flex items-center justify-center mx-auto mb-4 text-2xl">
                📧
              </div>
              <h2 className="text-xl font-black text-white mb-2">Check your email</h2>
              <p className="text-white/40 text-sm leading-relaxed mb-4">
                We sent a confirmation link to<br />
                <span className="text-indigo-300 font-medium">{email}</span>
              </p>
              <p className="text-white/30 text-xs leading-relaxed">
                Click the link in the email to activate your account, then come back and sign in.
              </p>
              <Link href="/login" className="mt-6 inline-block text-sm text-indigo-400 hover:text-indigo-300 font-semibold">
                Go to Sign In →
              </Link>
            </div>
          ) : (
            <>
          <h1 className="text-2xl font-black text-white mb-1">Create your Syllo</h1>
          <p className="text-white/40 text-sm mb-7">Your academic OS starts here. Free forever.</p>

          {error && (
            <div className="bg-red-500/10 border border-red-500/20 rounded-lg px-4 py-3 text-sm text-red-400 mb-5">
              {error}
            </div>
          )}

          <form onSubmit={handleSignup} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-white/40 mb-1.5 uppercase tracking-wide">Full Name</label>
              <input
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="Your name"
                required
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder:text-white/20 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
              />
            </div>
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
              <label className="block text-xs font-semibold text-white/40 mb-1.5 uppercase tracking-wide">Password</label>
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                required
                minLength={8}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder:text-white/20 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-indigo-500 hover:bg-indigo-400 disabled:opacity-60 text-white py-3 rounded-xl font-bold text-sm transition-colors mt-2 shadow-lg shadow-indigo-500/25"
            >
              {loading ? 'Creating your account...' : 'Build my Syllo'}
            </button>
          </form>

          <p className="text-center text-sm text-white/30 mt-6">
            Already have an account?{' '}
            <Link href="/login" className="text-indigo-400 hover:text-indigo-300 font-semibold">Sign in</Link>
          </p>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
