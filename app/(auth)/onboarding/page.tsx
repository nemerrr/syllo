'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { SylloMark } from '@/components/ui/SylloLogo'
import { useRouter } from 'next/navigation'
import { ArrowRight, Check, BookOpen, GraduationCap, User } from 'lucide-react'

const spring = { type: 'spring' as const, bounce: 0, duration: 0.45 }

const COLORS = [
  { hex: '#6366f1', label: 'Indigo' },
  { hex: '#8b5cf6', label: 'Violet' },
  { hex: '#f43f5e', label: 'Rose' },
  { hex: '#f59e0b', label: 'Amber' },
  { hex: '#10b981', label: 'Emerald' },
  { hex: '#06b6d4', label: 'Cyan' },
  { hex: '#f97316', label: 'Orange' },
  { hex: '#ec4899', label: 'Pink' },
]

export default function OnboardingPage() {
  const router = useRouter()
  const [step, setStep] = useState(0)
  const [direction, setDirection] = useState(1) // 1 = forward, -1 = back
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // Step 1 — Profile
  const [fullName, setFullName] = useState('')
  const [university, setUniversity] = useState('')
  const [major, setMajor] = useState('')

  // Step 2 — Course
  const [courseName, setCourseName] = useState('')
  const [courseCode, setCourseCode] = useState('')
  const [courseColor, setCourseColor] = useState('#6366f1')
  const [createdCourseId, setCreatedCourseId] = useState('')

  // Step 3 — Deadline
  const [deadlineType, setDeadlineType] = useState<'assignment' | 'exam'>('assignment')
  const [deadlineTitle, setDeadlineTitle] = useState('')
  const [deadlineDate, setDeadlineDate] = useState('')
  const [examWeight, setExamWeight] = useState('')

  function goTo(nextStep: number) {
    setDirection(nextStep > step ? 1 : -1)
    setStep(nextStep)
    setError('')
  }

  async function handleProfileNext() {
    if (!fullName.trim()) {
      setError('Full name is required')
      return
    }
    setLoading(true)
    setError('')
    try {
      await fetch('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ full_name: fullName.trim(), university: university.trim(), major: major.trim() }),
      })
    } catch {
      // Non-fatal — continue
    }
    setLoading(false)
    goTo(2)
  }

  async function handleCourseNext() {
    if (!courseName.trim()) {
      setError('Course name is required')
      return
    }
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/courses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: courseName.trim(), code: courseCode.trim() || undefined, color: courseColor, difficulty: 'medium' }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error || 'Failed to create course')
        setLoading(false)
        return
      }
      setCreatedCourseId(data.id)
    } catch {
      setError('Connection error. Please try again.')
      setLoading(false)
      return
    }
    setLoading(false)
    goTo(3)
  }

  async function handleDeadlineNext() {
    if (!deadlineTitle.trim() || !deadlineDate) {
      setError('Title and date are required')
      return
    }
    // Prevent past dates (belt-and-suspenders for the HTML min attribute)
    const today = new Date().toISOString().split('T')[0]
    if (deadlineDate < today) {
      setError('Date must be today or in the future')
      return
    }
    setLoading(true)
    setError('')
    try {
      if (deadlineType === 'assignment') {
        await fetch('/api/assignments', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: deadlineTitle.trim(), due_date: deadlineDate, course_id: createdCourseId, status: 'not_started' }),
        })
      } else {
        await fetch('/api/exams', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: deadlineTitle.trim(),
            exam_date: deadlineDate,
            course_id: createdCourseId,
            weight: examWeight ? Number(examWeight) : undefined,
          }),
        })
      }
    } catch {
      // Non-fatal — continue
    }
    setLoading(false)
    goTo(4)
  }

  const variants = {
    enter: (dir: number) => ({ x: dir * 30, opacity: 0 }),
    center: { x: 0, opacity: 1 },
    exit: (dir: number) => ({ x: dir * -30, opacity: 0 }),
  }

  return (
    <main className="relative min-h-screen bg-[#04040a] flex flex-col items-center justify-center px-4 py-8 overflow-hidden">

      {/* Background blobs */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-[-15%] right-[15%] w-[500px] h-[500px] rounded-full bg-violet-600/12 blur-3xl" />
        <div className="absolute bottom-[-10%] left-[10%] w-[400px] h-[400px] rounded-full bg-indigo-600/10 blur-3xl" />
        <div className="absolute top-[40%] right-[-10%] w-[300px] h-[300px] rounded-full bg-violet-500/6 blur-3xl" />
      </div>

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

            {/* Progress dots + step counter (not on welcome/done) */}
            {step > 0 && step < 4 && (
              <div className="flex flex-col items-center mb-6 gap-2">
                <div className="flex gap-2">
                  {[1, 2, 3].map(i => (
                    <div
                      key={i}
                      className={`rounded-full transition-all duration-300 ${
                        i === step
                          ? 'w-5 h-2 bg-indigo-500'
                          : i < step
                          ? 'w-2 h-2 bg-indigo-500/50'
                          : 'w-2 h-2 bg-zinc-700'
                      }`}
                    />
                  ))}
                </div>
                <p className="text-[11px] font-semibold text-white/50 uppercase tracking-wider">
                  Step {step} of 3
                </p>
              </div>
            )}

            <AnimatePresence mode="wait" custom={direction}>

              {/* ── Step 0: Welcome ── */}
              {step === 0 && (
                <motion.div
                  key="step-0"
                  custom={direction}
                  variants={variants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={spring}
                  className="text-center"
                >
                  <motion.div
                    initial={{ scale: 0.5, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: 'spring', bounce: 0.4, duration: 0.5, delay: 0.1 }}
                    className="flex justify-center mb-6"
                  >
                    <SylloMark size={56} />
                  </motion.div>

                  <h1 className="text-2xl font-black text-white tracking-tight mb-3">
                    Welcome to Syllo
                  </h1>
                  <p className="text-white/40 text-sm leading-relaxed mb-8">
                    Your AI academic OS is ready. Let&apos;s set it up in 60 seconds.
                  </p>

                  {/* Progress dots */}
                  <div className="flex justify-center gap-2 mb-8">
                    {[0, 1, 2, 3].map(i => (
                      <div
                        key={i}
                        className={`rounded-full ${i === 0 ? 'w-5 h-2 bg-indigo-500' : 'w-2 h-2 bg-zinc-700'}`}
                      />
                    ))}
                  </div>

                  <GradientButton onClick={() => goTo(1)} label="Get started" icon={<ArrowRight size={15} />} />
                </motion.div>
              )}

              {/* ── Step 1: Profile ── */}
              {step === 1 && (
                <motion.div
                  key="step-1"
                  custom={direction}
                  variants={variants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={spring}
                >
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-9 h-9 rounded-xl bg-indigo-500/15 border border-indigo-500/25 flex items-center justify-center">
                      <User size={16} className="text-indigo-400" />
                    </div>
                    <h2 className="text-xl font-black text-white tracking-tight">About you</h2>
                  </div>

                  <AnimatePresence>
                    {error && (
                      <motion.div
                        initial={{ opacity: 0, height: 0, marginBottom: 0 }}
                        animate={{ opacity: 1, height: 'auto', marginBottom: 16 }}
                        exit={{ opacity: 0, height: 0, marginBottom: 0 }}
                        transition={spring}
                        className="bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3 text-sm text-red-400 overflow-hidden"
                      >
                        {error}
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <div className="space-y-4 mb-6">
                    <OnboardInput label="Full Name" value={fullName} onChange={setFullName} placeholder="Your name" required />
                    <OnboardInput label="University" value={university} onChange={setUniversity} placeholder="e.g. MIT, Oxford" />
                    <OnboardInput label="Major / Program" value={major} onChange={setMajor} placeholder="e.g. Computer Science" />
                  </div>

                  <GradientButton onClick={handleProfileNext} label="Continue" icon={<ArrowRight size={15} />} loading={loading} />
                  <button onClick={() => goTo(0)} className="mt-3 text-sm text-white/50 hover:text-white/70 transition-colors w-full text-center py-2">← Back</button>
                </motion.div>
              )}

              {/* ── Step 2: First Course ── */}
              {step === 2 && (
                <motion.div
                  key="step-2"
                  custom={direction}
                  variants={variants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={spring}
                >
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-9 h-9 rounded-xl bg-violet-500/15 border border-violet-500/25 flex items-center justify-center">
                      <BookOpen size={16} className="text-violet-400" />
                    </div>
                    <div>
                      <h2 className="text-xl font-black text-white tracking-tight">Add your first course</h2>
                    </div>
                  </div>
                  <p className="text-white/50 text-xs mb-6 ml-12">You can add more later</p>

                  <AnimatePresence>
                    {error && (
                      <motion.div
                        initial={{ opacity: 0, height: 0, marginBottom: 0 }}
                        animate={{ opacity: 1, height: 'auto', marginBottom: 16 }}
                        exit={{ opacity: 0, height: 0, marginBottom: 0 }}
                        transition={spring}
                        className="bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3 text-sm text-red-400 overflow-hidden"
                      >
                        {error}
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <div className="space-y-4 mb-5">
                    <OnboardInput label="Course Name" value={courseName} onChange={setCourseName} placeholder="e.g. Introduction to Law" required />
                    <OnboardInput label="Course Code (optional)" value={courseCode} onChange={setCourseCode} placeholder="e.g. LAW101" />
                  </div>

                  {/* Color picker */}
                  <div className="mb-6">
                    <label className="block text-[11px] font-semibold text-white/60 uppercase tracking-wider mb-3">
                      Color
                    </label>
                    <div className="flex gap-2 flex-wrap">
                      {COLORS.map(c => (
                        <button
                          key={c.hex}
                          onClick={() => setCourseColor(c.hex)}
                          className="w-10 h-10 rounded-xl flex items-center justify-center transition-transform active:scale-90 hover:scale-110"
                          style={{ backgroundColor: c.hex }}
                          title={c.label}
                        >
                          {courseColor === c.hex && (
                            <Check size={14} className="text-white" strokeWidth={3} />
                          )}
                        </button>
                      ))}
                    </div>
                  </div>

                  <GradientButton onClick={handleCourseNext} label="Continue" icon={<ArrowRight size={15} />} loading={loading} />
                  <button onClick={() => goTo(1)} className="mt-3 text-sm text-white/50 hover:text-white/70 transition-colors w-full text-center py-2">← Back</button>
                </motion.div>
              )}

              {/* ── Step 3: First Deadline ── */}
              {step === 3 && (
                <motion.div
                  key="step-3"
                  custom={direction}
                  variants={variants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={spring}
                >
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-9 h-9 rounded-xl bg-rose-500/15 border border-rose-500/25 flex items-center justify-center">
                      <GraduationCap size={16} className="text-rose-400" />
                    </div>
                    <div>
                      <h2 className="text-xl font-black text-white tracking-tight">Add your first deadline</h2>
                    </div>
                  </div>
                  <p className="text-white/50 text-xs mb-6 ml-12">When&apos;s your next assignment or exam?</p>

                  <AnimatePresence>
                    {error && (
                      <motion.div
                        initial={{ opacity: 0, height: 0, marginBottom: 0 }}
                        animate={{ opacity: 1, height: 'auto', marginBottom: 16 }}
                        exit={{ opacity: 0, height: 0, marginBottom: 0 }}
                        transition={spring}
                        className="bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3 text-sm text-red-400 overflow-hidden"
                      >
                        {error}
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Type toggle */}
                  <div className="flex p-1 bg-white/[0.05] rounded-xl border border-white/[0.07] mb-5">
                    {(['assignment', 'exam'] as const).map(type => (
                      <button
                        key={type}
                        onClick={() => setDeadlineType(type)}
                        className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all capitalize ${
                          deadlineType === type
                            ? 'bg-white/[0.1] text-white shadow-sm'
                            : 'text-white/40 hover:text-white/60'
                        }`}
                      >
                        {type}
                      </button>
                    ))}
                  </div>

                  <div className="space-y-4 mb-6">
                    <OnboardInput
                      label="Title"
                      value={deadlineTitle}
                      onChange={setDeadlineTitle}
                      placeholder={deadlineType === 'assignment' ? 'e.g. Essay on Contract Law' : 'e.g. Midterm Exam'}
                      required
                    />
                    <div>
                      <label className="block text-[11px] font-semibold text-white/40 uppercase tracking-wider mb-2">
                        {deadlineType === 'assignment' ? 'Due Date' : 'Exam Date'}
                      </label>
                      <input
                        type="date"
                        value={deadlineDate}
                        onChange={e => setDeadlineDate(e.target.value)}
                        min={new Date().toISOString().split('T')[0]}
                        className="w-full bg-white/[0.06] border border-white/[0.09] rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500/40 transition-all [color-scheme:dark]"
                      />
                    </div>
                    {deadlineType === 'exam' && (
                      <OnboardInput
                        label="Weight % (optional)"
                        value={examWeight}
                        onChange={setExamWeight}
                        placeholder="e.g. 30"
                        type="number"
                      />
                    )}
                  </div>

                  <GradientButton onClick={handleDeadlineNext} label="Continue" icon={<ArrowRight size={15} />} loading={loading} />

                  <div className="flex items-center justify-between mt-3">
                    <button onClick={() => goTo(2)} className="text-sm text-white/50 hover:text-white/70 transition-colors py-2 px-2">← Back</button>
                    <button
                      onClick={() => goTo(4)}
                      className="text-sm text-white/50 hover:text-white/70 transition-colors py-2 px-2"
                    >
                      Skip for now
                    </button>
                  </div>
                </motion.div>
              )}

              {/* ── Step 4: Done ── */}
              {step === 4 && (
                <motion.div
                  key="step-4"
                  custom={direction}
                  variants={variants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={spring}
                  className="text-center"
                >
                  <motion.div
                    initial={{ scale: 0.5, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: 'spring', bounce: 0.4, duration: 0.5, delay: 0.1 }}
                    className="w-20 h-20 bg-emerald-500/15 border border-emerald-500/25 rounded-2xl flex items-center justify-center mx-auto mb-6"
                  >
                    <Check size={32} className="text-emerald-400" strokeWidth={2.5} />
                  </motion.div>

                  <h1 className="text-2xl font-black text-white tracking-tight mb-3">
                    You&apos;re all set!
                  </h1>
                  <p className="text-white/40 text-sm leading-relaxed mb-8">
                    Syllo is ready to help you study smarter.
                  </p>

                  <GradientButton
                    onClick={async () => {
                      try {
                        await fetch('/api/profile', {
                          method: 'PUT',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ onboarding_completed: true }),
                        })
                      } catch {}
                      router.push('/dashboard')
                    }}
                    label="Go to Dashboard"
                    icon={<ArrowRight size={15} />}
                  />
                </motion.div>
              )}

            </AnimatePresence>
          </div>
        </div>
      </motion.div>
    </main>
  )
}

/* ── Sub-components ── */

function OnboardInput({
  label,
  value,
  onChange,
  placeholder,
  required,
  type = 'text',
}: {
  label: string
  value: string
  onChange: (v: string) => void
  placeholder: string
  required?: boolean
  type?: string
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
        required={required}
        className="w-full bg-white/[0.06] border border-white/[0.09] rounded-xl px-4 py-3 text-base sm:text-sm text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500/40 transition-all"
      />
    </div>
  )
}

function GradientButton({
  onClick,
  label,
  icon,
  loading,
}: {
  onClick: () => void
  label: string
  icon?: React.ReactNode
  loading?: boolean
}) {
  return (
    <motion.button
      onClick={onClick}
      disabled={loading}
      whileTap={{ scale: 0.97 }}
      transition={{ type: 'spring', bounce: 0, duration: 0.2 }}
      className="relative w-full overflow-hidden rounded-xl py-3.5 font-bold text-sm text-white disabled:opacity-50"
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
            Loading…
          </>
        ) : (
          <>
            {label}
            {icon}
          </>
        )}
      </span>
    </motion.button>
  )
}
