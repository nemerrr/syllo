'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { SylloMark } from '@/components/ui/SylloLogo'
import { motion, AnimatePresence } from 'framer-motion'
import { Eye, EyeOff, ArrowRight, Mail } from 'lucide-react'

const spring = { type: 'spring' as const, bounce: 0, duration: 0.45 }
const springSnap = { type: 'spring' as const, bounce: 0, duration: 0.2 }

export default function SignupPage() {
  const router = useRouter()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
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
      options: { emailRedirectTo: `${window.location.origin}/api/auth/callback` }
    })
    if (signupError) {
      setError(signupError.message)
      setLoading(false)
      return
    }
    if (!data.session) {
      setNeedsConfirm(true)
      setLoading(false)
      return
    }
    if (data.user) {
      await supabase.from('student_profiles').upsert({ user_id: data.user.id, full_name: name })
      fetch('/api/send-welcome', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, name }),
      }).catch(() => {})
    }
    router.push('/onboarding')
    router.refresh()
    setLoading(false)
  }

  return (
    <div className="relative min-h-screen bg-[#04040a] flex flex-col items-center justify-center px-4 py-8 overflow-hidden">

      {/* Background */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-[-15%] right-[15%] w-[500px] h-[500px] rounded-full bg-violet-600/12 blur-3xl" />
        <div className="absolute bottom-[-10%] left-[10%] w-[400px] h-[400px] rounded-full bg-indigo-600/10 blur-3xl" />
        <div className="absolute top-[40%] right-[-10%] w-[300px] h-[300px] rounded-full bg-violet-500/6 blur-3xl" />
      </div>

      {/* Logo */}
      <motion.div
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ...spring, delay: 0.05 }}
        className="mb-8 relative"
      >
        <Link href="/" className="flex items-center gap-3">
          <SylloMark size={44} />
          <div>
            <div className="font-black text-white text-xl tracking-tight leading-none">Syllo</div>
            <div className="text-[10px] font-semibold text-white/30 tracking-widest uppercase mt-0.5">Academic OS</div>
          </div>
        </Link>
      </motion.div>

      {/* Card */}
      <motion.div
        initial={{ opacity: 0, y: 28, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ ...spring, delay: 0.1 }}
        className="relative w-full max-w-sm"
      >
        {/* Ambient glow */}
        <div className="absolute inset-0 bg-violet-500/8 blur-3xl rounded-3xl scale-110" />

        {/* Glass card */}
        <div className="relative bg-white/[0.055] backdrop-blur-2xl border border-white/[0.09] rounded-3xl shadow-2xl shadow-black/50 overflow-hidden">

          {/* Inner top highlight */}
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />
          <div className="absolute top-0 left-0 right-0 h-16 bg-gradient-to-b from-white/[0.04] to-transparent pointer-events-none" />

          <div className="relative p-8">
            <AnimatePresence mode="wait">
              {needsConfirm ? (
                /* ── Email sent ── */
                <motion.div
                  key="confirm"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={spring}
                  className="text-center py-2"
                >
                  <motion.div
                    initial={{ scale: 0.5, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: 'spring', bounce: 0.4, duration: 0.5 }}
                    className="w-16 h-16 bg-indigo-500/15 border border-indigo-500/25 rounded-2xl flex items-center justify-center mx-auto mb-5"
                  >
                    <Mail size={24} className="text-indigo-400" />
                  </motion.div>
                  <h2 className="text-xl font-black text-white tracking-tight mb-2">Check your inbox</h2>
                  <p className="text-white/60 text-sm leading-relaxed mb-1">Confirmation link sent to</p>
                  <p className="text-indigo-300 font-semibold text-sm mb-2">{email}</p>
                  <p className="text-white/25 text-xs leading-relaxed mb-6">
                    Click the link to activate your account, then sign in.
                  </p>
                  <Link
                    href="/login"
                    className="text-sm text-indigo-400 font-semibold hover:text-indigo-300 transition-colors"
                  >
                    Go to sign in →
                  </Link>
                </motion.div>
              ) : (
                /* ── Sign up form ── */
                <motion.div
                  key="signup"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={spring}
                >
                  <h1 className="text-2xl font-black text-white tracking-tight mb-3">Create your account</h1>

                  {/* Pricing badge */}
                  <div className="inline-flex items-center gap-1.5 bg-emerald-500/10 border border-emerald-500/20 rounded-full px-3 py-1.5 mb-7">
                    <span className="text-emerald-400 font-black text-xs">FREE</span>
                    <span className="text-white/35 text-xs">· Pro $20/mo</span>
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400">60% OFF</span>
                  </div>

                  <AnimatePresence>
                    {error && (
                      <motion.div
                        initial={{ opacity: 0, height: 0, marginBottom: 0 }}
                        animate={{ opacity: 1, height: 'auto', marginBottom: 20 }}
                        exit={{ opacity: 0, height: 0, marginBottom: 0 }}
                        transition={spring}
                        className="bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3 text-sm text-red-400 overflow-hidden"
                      >
                        {error}
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <form onSubmit={handleSignup} className="space-y-4">
                    <InputField label="Full Name" type="text" value={name} onChange={setName} placeholder="Your name" />
                    <InputField label="Email" type="email" value={email} onChange={setEmail} placeholder="you@university.edu" />

                    {/* Password with show/hide */}
                    <div>
                      <label className="block text-[11px] font-semibold text-white/60 uppercase tracking-wider mb-2">
                        Password
                      </label>
                      <div className="relative">
                        <input
                          type={showPassword ? 'text' : 'password'}
                          value={password}
                          onChange={e => setPassword(e.target.value)}
                          placeholder="At least 8 characters"
                          required
                          minLength={8}
                          className="w-full bg-white/[0.06] border border-white/[0.09] rounded-xl px-4 py-3 pr-11 text-sm text-white placeholder:text-white/20 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500/40 transition-all"
                        />
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.85 }}
                          transition={springSnap}
                          onClick={() => setShowPassword(v => !v)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/60 transition-colors p-1"
                        >
                          {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                        </motion.button>
                      </div>
                    </div>

                    <SubmitButton loading={loading} label="Create account" />
                  </form>

                  <p className="text-center text-sm text-white/30 mt-6">
                    Already have an account?{' '}
                    <Link href="/login" className="text-indigo-400 font-semibold hover:text-indigo-300 transition-colors">
                      Sign in
                    </Link>
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </motion.div>

      {/* Footer hint */}
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.4, duration: 0.4 }}
        className="mt-8 text-xs text-white/15 relative"
      >
        Cancel anytime · No commitment
      </motion.p>
    </div>
  )
}

/* ── Shared sub-components ── */

function InputField({
  label, type, value, onChange, placeholder,
}: {
  label: string
  type: string
  value: string
  onChange: (v: string) => void
  placeholder: string
}) {
  const id = label.toLowerCase().replace(/\s+/g, '-')
  return (
    <div>
      <label htmlFor={id} className="block text-[11px] font-semibold text-white/60 uppercase tracking-wider mb-2">
        {label}
      </label>
      <input
        id={id}
        type={type}
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        required
        className="w-full bg-white/[0.06] border border-white/[0.09] rounded-xl px-4 py-3 text-sm text-white placeholder:text-white/20 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500/40 transition-all"
      />
    </div>
  )
}

function SubmitButton({ loading, label }: { loading: boolean; label: string }) {
  return (
    <motion.button
      type="submit"
      disabled={loading}
      whileTap={{ scale: 0.97 }}
      transition={{ type: 'spring', bounce: 0, duration: 0.2 }}
      className="relative w-full overflow-hidden rounded-xl py-3.5 font-bold text-sm text-white disabled:opacity-50 mt-1"
      style={{
        background: loading
          ? 'rgba(99,102,241,0.5)'
          : 'linear-gradient(180deg, #6f74f2 0%, #5254e0 100%)',
        boxShadow: loading ? 'none' : '0 2px 20px rgba(99,102,241,0.35), inset 0 1px 0 rgba(255,255,255,0.15)',
      }}
    >
      {/* Inner top highlight */}
      <span className="absolute inset-x-0 top-0 h-px bg-white/20" />

      <span className="relative flex items-center justify-center gap-2">
        {loading ? (
          <>
            <motion.span
              animate={{ rotate: 360 }}
              transition={{ duration: 0.8, repeat: Infinity, ease: 'linear' }}
              className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full inline-block"
            />
            Creating account…
          </>
        ) : (
          <>
            {label}
            <ArrowRight size={15} />
          </>
        )}
      </span>
    </motion.button>
  )
}
