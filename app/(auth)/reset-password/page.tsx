'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { SylloMark } from '@/components/ui/SylloLogo'
import { motion, AnimatePresence } from 'framer-motion'
import { Eye, EyeOff, ArrowRight, Check, AlertTriangle, Lock } from 'lucide-react'

const spring = { type: 'spring' as const, bounce: 0, duration: 0.45 }
const springSnap = { type: 'spring' as const, bounce: 0, duration: 0.2 }

export default function ResetPasswordPage() {
  const router = useRouter()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<{ password?: string; confirm?: string }>({})
  const [done, setDone] = useState(false)
  const [checking, setChecking] = useState(true)
  const [hasSession, setHasSession] = useState(false)

  useEffect(() => {
    const supabase = createClient()
    const params = new URLSearchParams(window.location.search)
    const tokenHash = params.get('token_hash')
    const type = params.get('type')

    if (tokenHash && type === 'recovery') {
      // Verify the recovery token from the email link
      supabase.auth.verifyOtp({ token_hash: tokenHash, type: 'recovery' }).then(({ error }) => {
        if (!error) {
          setHasSession(true)
          // Clean the URL so the token isn't visible
          window.history.replaceState({}, '', '/reset-password')
        }
        setChecking(false)
      })
    } else {
      // Check for existing session (e.g. user navigated here while logged in)
      supabase.auth.getSession().then(({ data: { session } }) => {
        if (session) setHasSession(true)
        setChecking(false)
      })
    }
  }, [])

  function validateFields(): boolean {
    const errors: { password?: string; confirm?: string } = {}
    if (!password) {
      errors.password = 'Password is required'
    } else if (password.length < 8) {
      errors.password = 'Password must be at least 8 characters'
    }
    if (!confirm) {
      errors.confirm = 'Please confirm your password'
    } else if (password !== confirm) {
      errors.confirm = 'Passwords do not match'
    }
    setFieldErrors(errors)
    return Object.keys(errors).length === 0
  }

  async function handleReset(e: React.FormEvent) {
    e.preventDefault()
    if (!validateFields()) return
    setLoading(true)
    setError('')
    const supabase = createClient()
    const { error } = await supabase.auth.updateUser({ password })
    if (error) {
      setError(error.message)
      setLoading(false)
    } else {
      setDone(true)
      setTimeout(() => router.push('/dashboard'), 2500)
    }
  }

  if (checking) {
    return (
      <div className="relative min-h-screen bg-[#04040a] flex items-center justify-center">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-[-15%] left-[20%] w-[500px] h-[500px] rounded-full bg-indigo-600/12 blur-3xl" />
        </div>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex flex-col items-center gap-4"
        >
          <div className="w-8 h-8 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-white/50">Verifying your link...</p>
        </motion.div>
      </div>
    )
  }

  return (
    <main className="relative min-h-screen bg-[#04040a] flex flex-col items-center justify-center px-4 py-8 overflow-hidden">

      {/* Background */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-[-15%] left-[20%] w-[500px] h-[500px] rounded-full bg-indigo-600/12 blur-3xl" />
        <div className="absolute bottom-[-10%] right-[15%] w-[400px] h-[400px] rounded-full bg-violet-600/10 blur-3xl" />
        <div className="absolute top-[40%] right-[-10%] w-[300px] h-[300px] rounded-full bg-indigo-500/6 blur-3xl" />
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
            <div className="text-[10px] font-semibold text-white/50 tracking-widest uppercase mt-0.5">Academic OS</div>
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
        <div className="absolute inset-0 bg-indigo-500/8 blur-3xl rounded-3xl scale-110" />

        {/* Glass card */}
        <div className="relative bg-white/[0.055] backdrop-blur-2xl border border-white/[0.09] rounded-3xl shadow-2xl shadow-black/50 overflow-hidden">

          {/* Inner top highlight */}
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />
          <div className="absolute top-0 left-0 right-0 h-16 bg-gradient-to-b from-white/[0.04] to-transparent pointer-events-none" />

          <div className="relative p-8">
            <AnimatePresence mode="wait">
              {done ? (
                /* ── Success ── */
                <motion.div
                  key="done"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={spring}
                  className="text-center py-2"
                >
                  <motion.div
                    initial={{ scale: 0.5, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: 'spring', bounce: 0.4, duration: 0.5 }}
                    className="w-16 h-16 bg-emerald-500/15 border border-emerald-500/25 rounded-2xl flex items-center justify-center mx-auto mb-5"
                  >
                    <Check size={24} className="text-emerald-400" strokeWidth={2.5} />
                  </motion.div>
                  <h2 className="text-xl font-black text-white tracking-tight mb-2">Password updated!</h2>
                  <p className="text-white/55 text-sm leading-relaxed mb-1">Your new password has been saved.</p>
                  <p className="text-white/40 text-xs">Redirecting to your dashboard...</p>
                </motion.div>
              ) : !hasSession ? (
                /* ── Invalid/Expired Link ── */
                <motion.div
                  key="invalid"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={spring}
                  className="text-center py-2"
                >
                  <motion.div
                    initial={{ scale: 0.5, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: 'spring', bounce: 0.4, duration: 0.5 }}
                    className="w-16 h-16 bg-amber-500/15 border border-amber-500/25 rounded-2xl flex items-center justify-center mx-auto mb-5"
                  >
                    <AlertTriangle size={24} className="text-amber-400" />
                  </motion.div>
                  <h2 className="text-xl font-black text-white tracking-tight mb-2">Invalid or expired link</h2>
                  <p className="text-white/55 text-sm leading-relaxed mb-6">
                    This password reset link is no longer valid. Please request a new one from the sign in page.
                  </p>
                  <Link
                    href="/login"
                    className="inline-flex items-center gap-2 text-sm text-indigo-400 font-semibold hover:text-indigo-300 transition-colors"
                  >
                    <ArrowRight size={14} className="rotate-180" />
                    Back to sign in
                  </Link>
                </motion.div>
              ) : (
                /* ── New Password Form ── */
                <motion.div
                  key="form"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={spring}
                >
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-10 h-10 bg-indigo-500/15 border border-indigo-500/25 rounded-xl flex items-center justify-center">
                      <Lock size={18} className="text-indigo-400" />
                    </div>
                    <div>
                      <h1 className="text-xl font-black text-white tracking-tight">Set new password</h1>
                      <p className="text-white/55 text-xs">Choose a strong password for your account</p>
                    </div>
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

                  <form onSubmit={handleReset} className="space-y-4">
                    {/* New Password */}
                    <div>
                      <label htmlFor="new-password" className="block text-[11px] font-semibold text-white/60 uppercase tracking-wider mb-2">
                        New Password
                      </label>
                      <div className="relative">
                        <input
                          id="new-password"
                          type={showPassword ? 'text' : 'password'}
                          value={password}
                          onChange={e => setPassword(e.target.value)}
                          placeholder="At least 8 characters"
                          required
                          minLength={8}
                          autoComplete="new-password"
                          className="w-full bg-white/[0.06] border border-white/[0.09] rounded-xl px-4 py-3 pr-11 text-base sm:text-sm text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500/40 transition-all"
                        />
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.85 }}
                          transition={springSnap}
                          onClick={() => setShowPassword(v => !v)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-white/50 hover:text-white/70 transition-colors p-2"
                        >
                          {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                        </motion.button>
                      </div>
                      {fieldErrors.password && (
                        <p className="text-[11px] mt-1.5 text-red-400/70">{fieldErrors.password}</p>
                      )}
                    </div>

                    {/* Confirm Password */}
                    <div>
                      <label htmlFor="confirm-password" className="block text-[11px] font-semibold text-white/60 uppercase tracking-wider mb-2">
                        Confirm Password
                      </label>
                      <div className="relative">
                        <input
                          id="confirm-password"
                          type={showConfirm ? 'text' : 'password'}
                          value={confirm}
                          onChange={e => setConfirm(e.target.value)}
                          placeholder="Repeat your password"
                          required
                          minLength={8}
                          autoComplete="new-password"
                          className="w-full bg-white/[0.06] border border-white/[0.09] rounded-xl px-4 py-3 pr-11 text-base sm:text-sm text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500/40 transition-all"
                        />
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.85 }}
                          transition={springSnap}
                          onClick={() => setShowConfirm(v => !v)}
                          aria-label={showConfirm ? 'Hide password' : 'Show password'}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-white/50 hover:text-white/70 transition-colors p-2"
                        >
                          {showConfirm ? <EyeOff size={15} /> : <Eye size={15} />}
                        </motion.button>
                      </div>
                      {fieldErrors.confirm && (
                        <p className="text-[11px] mt-1.5 text-red-400/70">{fieldErrors.confirm}</p>
                      )}
                      {/* Match indicator */}
                      {!fieldErrors.confirm && confirm.length > 0 && (
                        <motion.p
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          className={`text-[11px] mt-1.5 ${password === confirm ? 'text-emerald-400' : 'text-red-400/70'}`}
                        >
                          {password === confirm ? 'Passwords match' : 'Passwords do not match'}
                        </motion.p>
                      )}
                    </div>

                    {/* Submit */}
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
                      <span className="absolute inset-x-0 top-0 h-px bg-white/20" />
                      <span className="relative flex items-center justify-center gap-2">
                        {loading ? (
                          <>
                            <motion.span
                              animate={{ rotate: 360 }}
                              transition={{ duration: 0.8, repeat: Infinity, ease: 'linear' }}
                              className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full inline-block"
                            />
                            Saving...
                          </>
                        ) : (
                          <>
                            Set new password
                            <ArrowRight size={15} />
                          </>
                        )}
                      </span>
                    </motion.button>
                  </form>

                  <p className="text-center text-sm text-white/50 mt-6">
                    <Link href="/login" className="text-indigo-400 font-semibold hover:text-indigo-300 transition-colors">
                      ← Back to sign in
                    </Link>
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </motion.div>
    </main>
  )
}
