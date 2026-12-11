'use client'

import { useState, useEffect, useRef, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { useTheme } from 'next-themes'
import { Input } from '@/components/ui/input'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'
import {
  User, Brain, Clock, LogOut, CheckCircle2,
  GraduationCap, ChevronRight, Save, Moon, Sun, Sunrise, Sunset,
  Zap, Check, Palette, AlertTriangle, Trash2, Lock, Eye, EyeOff,
  Download, FileDown
} from 'lucide-react'

const THEMES = [
  { id: 'dark',         label: 'Dark',         bg: '#09090f', card: '#111113', accent: '#6366f1', fg: '#f0f0ff' },
  { id: 'light',        label: 'Light',        bg: '#f4f4f8', card: '#ffffff', accent: '#6366f1', fg: '#09090b' },
  { id: 'purple-dark',  label: 'Purple Dark',  bg: '#0a0812', card: '#120f1d', accent: '#8b5cf6', fg: '#f5f3ff' },
  { id: 'purple-light', label: 'Purple Light', bg: '#faf7ff', card: '#ffffff', accent: '#7c3aed', fg: '#2e1065' },
]

interface Profile {
  full_name: string
  university: string
  major: string
  year: number
  semester: string
  study_preferences: {
    preferred_times: string[]
    session_length: number
    break_length: number
    daily_hours: number
  }
}

const DEFAULT_PREFS = {
  preferred_times: ['morning'],
  session_length: 45,
  break_length: 10,
  daily_hours: 4,
}

const TIME_OPTIONS = [
  { id: 'morning', label: 'Morning', icon: Sunrise, time: '6am–12pm' },
  { id: 'afternoon', label: 'Afternoon', icon: Sun, time: '12–5pm' },
  { id: 'evening', label: 'Evening', icon: Sunset, time: '5–9pm' },
  { id: 'night', label: 'Night', icon: Moon, time: '9pm+' },
]

function getInitials(name: string, email: string) {
  const parts = (name || email || '?').split(' ').filter(Boolean)
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase()
  if (parts[0]) return parts[0].slice(0, 2).toUpperCase()
  return '?'
}

export default function SettingsPage() {
  return (
    <Suspense>
      <SettingsContent />
    </Suspense>
  )
}

function SettingsContent() {
  const searchParams = useSearchParams()
  const upgradeRef = useRef<HTMLDivElement>(null)
  const { theme, setTheme } = useTheme()
  const [profile, setProfile] = useState<Profile>({
    full_name: '', university: '', major: '', year: 1, semester: '',
    study_preferences: DEFAULT_PREFS,
  })
  const [plan, setPlan] = useState('free')
  const [hasStripeSubscription, setHasStripeSubscription] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)
  const [email, setEmail] = useState('')
  const [activeSection, setActiveSection] = useState<string | null>(null)
  const [checkingOut, setCheckingOut] = useState(false)
  const [managingBilling, setManagingBilling] = useState(false)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [changingPassword, setChangingPassword] = useState(false)
  const [showCurrentPw, setShowCurrentPw] = useState(false)
  const [showNewPw, setShowNewPw] = useState(false)
  const [showConfirmPw, setShowConfirmPw] = useState(false)
  const [exporting, setExporting] = useState(false)
  const supabaseRef = useRef(createClient())
  const userIdRef = useRef<string | null>(null)

  useEffect(() => {
    async function load() {
      try {
        const supabase = supabaseRef.current
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) { window.location.href = '/login'; return }
        userIdRef.current = user.id
        setEmail(user.email || '')
        const { data } = await supabase.from('student_profiles').select('*').eq('user_id', user.id).single()
        if (data) {
          setProfile({
            full_name: data.full_name || '',
            university: data.university || '',
            major: data.major || '',
            year: data.year || 1,
            semester: data.semester || '',
            study_preferences: data.study_preferences || DEFAULT_PREFS,
          })
          setPlan(data.plan || 'free')
          setHasStripeSubscription(!!data.stripe_customer_id)
          if (!data.full_name) setActiveSection('profile')
        } else {
          setActiveSection('profile')
        }
      } catch {
        toast.error('Failed to load settings')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  useEffect(() => {
    const upgradeParam = searchParams.get('upgrade')
    if (upgradeParam === '1' && upgradeRef.current) {
      setTimeout(() => upgradeRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 400)
    }
    if (upgradeParam === 'success') {
      toast.success('Welcome to Syllo Pro! Your account has been upgraded.')
      // Poll for plan update — webhook may take a few seconds after redirect
      const refreshPlan = async () => {
        const supabase = createClient()
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) return
        // Try up to 10 times (20 seconds total) waiting for webhook to process
        for (let i = 0; i < 10; i++) {
          const { data } = await supabase.from('student_profiles').select('plan, stripe_customer_id').eq('user_id', user.id).single()
          if (data?.plan === 'pro') {
            setPlan('pro')
            if (data.stripe_customer_id) setHasStripeSubscription(true)
            return
          }
          await new Promise(r => setTimeout(r, 2000))
        }
      }
      refreshPlan()
    }
    if (upgradeParam === 'cancelled') {
      toast('Checkout cancelled — no charges were made.')
    }
  }, [searchParams, loading])

  function update(field: string, value: string | number) {
    setProfile(prev => ({ ...prev, [field]: value }))
  }

  function updatePref(field: string, value: number | string[]) {
    setProfile(prev => ({ ...prev, study_preferences: { ...prev.study_preferences, [field]: value } }))
  }

  async function saveProfile() {
    if (!userIdRef.current) return
    setSaving(true)
    try {
      const { error } = await supabaseRef.current.from('student_profiles').upsert({
        user_id: userIdRef.current, ...profile, updated_at: new Date().toISOString(),
      }, { onConflict: 'user_id' })
      if (error) throw error
      toast.success('Profile saved successfully')
    } catch {
      toast.error('Failed to save profile')
    } finally {
      setSaving(false)
    }
  }

  async function handleLogout() {
    setLoggingOut(true)
    await supabaseRef.current.auth.signOut()
    window.location.href = '/login'
  }

  async function handleStripeCheckout() {
    if (checkingOut) return
    setCheckingOut(true)
    try {
      const res = await fetch('/api/stripe/checkout', { method: 'POST' })
      const data = await res.json()
      if (data.url) {
        window.location.href = data.url
      } else {
        console.error('Checkout failed:', res.status, data)
        toast.error(data.error || 'Could not start checkout')
      }
    } catch (err) {
      console.error('Checkout exception:', err)
      toast.error('Could not start checkout — please try again')
    } finally {
      setCheckingOut(false)
    }
  }

  async function handleManageBilling() {
    if (managingBilling) return
    setManagingBilling(true)
    try {
      const res = await fetch('/api/stripe/portal', { method: 'POST' })
      const data = await res.json()
      if (data.url) {
        window.location.href = data.url
      } else {
        toast.error('Could not open billing portal')
      }
    } catch {
      toast.error('Could not open billing portal')
    } finally {
      setManagingBilling(false)
    }
  }

  async function handleChangePassword() {
    if (!currentPassword) {
      toast.error('Please enter your current password')
      return
    }
    if (newPassword.length < 8) {
      toast.error('New password must be at least 8 characters')
      return
    }
    if (newPassword !== confirmPassword) {
      toast.error('New passwords do not match')
      return
    }
    setChangingPassword(true)
    try {
      const supabase = supabaseRef.current
      // Verify current password by re-authenticating
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password: currentPassword,
      })
      if (signInError) {
        toast.error('Current password is incorrect')
        return
      }
      // Update to new password
      const { error } = await supabase.auth.updateUser({ password: newPassword })
      if (error) throw error
      toast.success('Password changed successfully')
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setActiveSection(null)
    } catch {
      toast.error('Failed to change password')
    } finally {
      setChangingPassword(false)
    }
  }

  async function handleExportData() {
    if (exporting || !userIdRef.current) return
    setExporting(true)
    try {
      const supabase = supabaseRef.current
      const uid = userIdRef.current
      const [profileRes, coursesRes, assignmentsRes, examsRes, sessionsRes, documentsRes, conversationsRes, quizAttemptsRes] = await Promise.all([
        supabase.from('student_profiles').select('*').eq('user_id', uid).single(),
        supabase.from('courses').select('*').eq('user_id', uid).eq('is_active', true),
        supabase.from('assignments').select('*').eq('user_id', uid),
        supabase.from('exams').select('*').eq('user_id', uid),
        supabase.from('study_sessions').select('*').eq('user_id', uid),
        supabase.from('documents').select('id, name, file_type, file_size, status, page_count, summary, created_at').eq('user_id', uid),
        supabase.from('ai_conversations').select('id, title, course_id, created_at').eq('user_id', uid).order('created_at', { ascending: false }),
        supabase.from('quiz_attempts').select('*').eq('user_id', uid).order('completed_at', { ascending: false }),
      ])
      // Fetch AI messages for each conversation
      const convIds = (conversationsRes.data || []).map((c: { id: string }) => c.id)
      const aiMessages: Record<string, unknown[]> = {}
      if (convIds.length > 0) {
        const { data: msgs } = await supabase
          .from('ai_messages')
          .select('conversation_id, role, content, created_at')
          .in('conversation_id', convIds.slice(0, 50))
          .order('created_at', { ascending: true })
        if (msgs) {
          for (const m of msgs) {
            const cid = (m as { conversation_id: string }).conversation_id
            if (!aiMessages[cid]) aiMessages[cid] = []
            aiMessages[cid].push(m)
          }
        }
      }
      const exportData = {
        exported_at: new Date().toISOString(),
        profile: profileRes.data,
        courses: coursesRes.data || [],
        assignments: assignmentsRes.data || [],
        exams: examsRes.data || [],
        study_sessions: sessionsRes.data || [],
        documents: documentsRes.data || [],
        ai_conversations: (conversationsRes.data || []).map((c: { id: string }) => ({
          ...c,
          messages: aiMessages[c.id] || [],
        })),
        quiz_attempts: quizAttemptsRes.data || [],
      }
      const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `syllo-data-export-${new Date().toLocaleDateString('en-CA')}.json`
      a.click()
      URL.revokeObjectURL(url)
      toast.success('Data exported successfully')
    } catch {
      toast.error('Failed to export data')
    } finally {
      setExporting(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen p-4 sm:p-6" style={{ background: 'var(--bg)' }}>
        <div className="max-w-lg mx-auto space-y-4">
          <div className="h-36 rounded-2xl animate-pulse" style={{ background: 'var(--bg-card)' }} />
          <div className="h-64 rounded-2xl animate-pulse" style={{ background: 'var(--bg-card)' }} />
          <div className="h-48 rounded-2xl animate-pulse" style={{ background: 'var(--bg-card)' }} />
        </div>
      </div>
    )
  }

  const initials = getInitials(profile.full_name, email)
  const prefs = profile.study_preferences

  return (
    <div className="min-h-screen pb-28 lg:pb-10" style={{ background: 'var(--bg)' }}>
      <div className="max-w-lg mx-auto px-4 pt-6 sm:px-6 space-y-4">

        {/* ── Hero Profile Card ── */}
        <div className="relative overflow-hidden border border-indigo-500/20 rounded-2xl p-6"
          style={{ background: 'linear-gradient(135deg, rgba(99,102,241,0.1) 0%, var(--bg-card) 50%, var(--bg-card) 100%)' }}>
          {/* Glow blob */}
          <div className="absolute -top-10 -right-10 w-40 h-40 bg-indigo-600/10 rounded-full blur-2xl pointer-events-none" />

          <div className="flex items-start gap-4 relative">
            {/* Large avatar */}
            <div className="w-16 h-16 bg-indigo-500 rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-500/30 shrink-0">
              <span className="text-xl font-black text-white tracking-tight">{initials}</span>
            </div>

            <div className="flex-1 min-w-0">
              <h1 className="text-lg font-bold truncate" style={{ color: 'var(--fg)' }}>
                {profile.full_name || 'Set your name'}
              </h1>
              <p className="text-sm truncate mt-0.5" style={{ color: 'var(--fg-dim)' }}>{email}</p>
              {profile.university && (
                <div className="flex items-center gap-1.5 mt-2">
                  <GraduationCap size={12} className="text-indigo-400 shrink-0" />
                  <span className="text-xs truncate" style={{ color: 'var(--fg-faint)' }}>{profile.university}</span>
                </div>
              )}
            </div>
          </div>

          {/* Sign out button — prominent, easy to tap */}
          <button
            onClick={handleLogout}
            disabled={loggingOut}
            className="mt-5 w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm font-semibold active:scale-[0.98] transition-all hover:bg-red-500/15"
          >
            <LogOut size={15} />
            {loggingOut ? 'Signing out…' : 'Sign Out'}
          </button>
        </div>

        {/* ── Profile Fields ── */}
        <Section
          icon={User}
          title="Student Profile"
          open={activeSection === 'profile'}
          onToggle={() => setActiveSection(s => s === 'profile' ? null : 'profile')}
        >
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label htmlFor="settings-fullname" className="block text-xs font-medium mb-1.5" style={{ color: 'var(--fg-faint)' }}>Full Name</label>
              <Input
                id="settings-fullname"
                value={profile.full_name}
                onChange={e => update('full_name', e.target.value)}
                placeholder="Your full name"
                style={{ background: 'var(--bg-input)', borderColor: 'var(--border)', color: 'var(--fg)' }}
                className="placeholder:opacity-40 focus:border-indigo-500/50 focus:ring-indigo-500/20"
              />
            </div>
            <div className="col-span-2">
              <label htmlFor="settings-email" className="block text-xs font-medium mb-1.5" style={{ color: 'var(--fg-faint)' }}>Email</label>
              <Input
                id="settings-email"
                value={email}
                disabled
                style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-sub)', color: 'var(--fg-faint)' }}
                className="cursor-not-allowed"
              />
              <p className="text-[10px] mt-1" style={{ color: 'var(--fg-faint)' }}>Email is linked to your account and cannot be changed</p>
            </div>
            <div className="col-span-2">
              <label htmlFor="settings-university" className="block text-xs font-medium mb-1.5" style={{ color: 'var(--fg-faint)' }}>University</label>
              <Input
                id="settings-university"
                value={profile.university}
                onChange={e => update('university', e.target.value)}
                placeholder="Your university"
                style={{ background: 'var(--bg-input)', borderColor: 'var(--border)', color: 'var(--fg)' }}
                className="placeholder:opacity-40 focus:border-indigo-500/50 focus:ring-indigo-500/20"
              />
            </div>
            <div>
              <label htmlFor="settings-major" className="block text-xs font-medium mb-1.5" style={{ color: 'var(--fg-faint)' }}>Major</label>
              <Input
                id="settings-major"
                value={profile.major}
                onChange={e => update('major', e.target.value)}
                placeholder="Computer Science"
                style={{ background: 'var(--bg-input)', borderColor: 'var(--border)', color: 'var(--fg)' }}
                className="placeholder:opacity-40 focus:border-indigo-500/50 focus:ring-indigo-500/20"
              />
            </div>
            <div>
              <label htmlFor="settings-year" className="block text-xs font-medium mb-1.5" style={{ color: 'var(--fg-faint)' }}>Year</label>
              <select
                id="settings-year"
                value={profile.year}
                onChange={e => update('year', parseInt(e.target.value))}
                className="w-full rounded-lg px-3 py-2 text-base lg:text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500/50"
                style={{ background: 'var(--bg-input)', border: '1px solid var(--border)', color: 'var(--fg)' }}
              >
                {[1,2,3,4,5,6].map(y => <option key={y} value={y}>Year {y}</option>)}
              </select>
            </div>
            <div className="col-span-2">
              <label htmlFor="settings-semester" className="block text-xs font-medium mb-1.5" style={{ color: 'var(--fg-faint)' }}>Semester</label>
              <Input
                id="settings-semester"
                value={profile.semester}
                onChange={e => update('semester', e.target.value)}
                placeholder="Fall 2026"
                style={{ background: 'var(--bg-input)', borderColor: 'var(--border)', color: 'var(--fg)' }}
                className="placeholder:opacity-40 focus:border-indigo-500/50 focus:ring-indigo-500/20"
              />
            </div>
          </div>

          <button
            onClick={saveProfile}
            disabled={saving}
            className="mt-4 w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white text-sm font-semibold active:scale-[0.98] transition-all disabled:opacity-60"
          >
            <Save size={15} />
            {saving ? 'Saving…' : 'Save Profile'}
          </button>
        </Section>

        {/* ── Study Preferences ── */}
        <Section
          icon={Clock}
          title="Study Preferences"
          open={activeSection === 'study'}
          onToggle={() => setActiveSection(s => s === 'study' ? null : 'study')}
        >
          {/* Stats row */}
          <div className="grid grid-cols-3 gap-2 mb-5">
            {[
              { label: 'Daily hours', field: 'daily_hours', value: prefs.daily_hours, min: 1, max: 12, unit: 'h' },
              { label: 'Session', field: 'session_length', value: prefs.session_length, min: 15, max: 120, step: 5, unit: 'min' },
              { label: 'Break', field: 'break_length', value: prefs.break_length, min: 5, max: 30, step: 5, unit: 'min' },
            ].map(({ label, field, value, min, max, step, unit }) => (
              <div key={field} className="rounded-xl p-3 text-center" style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-sub)' }}>
                <div className="text-xl font-bold" style={{ color: 'var(--fg)' }}>{value}<span className="text-xs ml-0.5" style={{ color: 'var(--fg-faint)' }}>{unit}</span></div>
                <label htmlFor={`settings-${field}`} className="block text-[10px] mt-1 mb-2" style={{ color: 'var(--fg-faint)' }}>{label}</label>
                <input
                  id={`settings-${field}`}
                  type="range"
                  min={min}
                  max={max}
                  step={step || 1}
                  value={value}
                  onChange={e => updatePref(field, parseInt(e.target.value))}
                  className="w-full accent-indigo-500"
                />
              </div>
            ))}
          </div>

          {/* Time preferences */}
          <div>
            <label className="block text-xs font-medium mb-3" style={{ color: 'var(--fg-faint)' }}>Preferred study times</label>
            <div className="grid grid-cols-2 gap-2">
              {TIME_OPTIONS.map(({ id, label, icon: Icon, time }) => {
                const active = prefs.preferred_times.includes(id)
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      const current = prefs.preferred_times
                      const next = current.includes(id) ? current.filter(x => x !== id) : [...current, id]
                      updatePref('preferred_times', next)
                    }}
                    className={`flex items-center gap-3 p-3 rounded-xl border text-left transition-all active:scale-[0.97] ${
                      active
                        ? 'bg-indigo-500/15 border-indigo-500/40 text-indigo-300'
                        : 'hover:opacity-80'
                    }`}
                    style={!active ? { background: 'var(--bg-surface)', borderColor: 'var(--border-sub)', color: 'var(--fg-dim)' } : undefined}
                  >
                    <Icon size={16} className={active ? 'text-indigo-400' : ''} style={!active ? { color: 'var(--fg-faint)' } : undefined} />
                    <div>
                      <div className="text-xs font-semibold">{label}</div>
                      <div className="text-[10px] opacity-60">{time}</div>
                    </div>
                    {active && <CheckCircle2 size={14} className="ml-auto text-indigo-400 shrink-0" />}
                  </button>
                )
              })}
            </div>
          </div>

          <button
            onClick={saveProfile}
            disabled={saving}
            className="mt-4 w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white text-sm font-semibold active:scale-[0.98] transition-all disabled:opacity-60"
          >
            <Save size={15} />
            {saving ? 'Saving…' : 'Save Preferences'}
          </button>
        </Section>

        {/* ── AI Features ── */}
        <Section
          icon={Brain}
          title="AI Features"
          open={activeSection === 'ai'}
          onToggle={() => setActiveSection(s => s === 'ai' ? null : 'ai')}
        >
          <div className="flex items-center gap-3 p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
            <CheckCircle2 size={18} className="text-emerald-400 shrink-0" />
            <div>
              <p className="text-sm font-semibold" style={{ color: 'var(--fg)' }}>AI features are active</p>
              <p className="text-xs mt-0.5" style={{ color: 'var(--fg-dim)' }}>AI Tutor, Panic Mode, Quiz Generator, and smart recommendations are ready to use.</p>
            </div>
          </div>
          <div className="mt-3 space-y-1.5 text-xs" style={{ color: 'var(--fg-dim)' }}>
            {['AI Tutor — ask questions about your courses', 'Quiz & Flashcard generation', 'Revision sheet builder', 'Panic Mode — emergency study plans', 'Smart study recommendations'].map(f => (
              <div key={f} className="flex items-center gap-2">
                <Check size={10} className="text-emerald-400 shrink-0" /> {f}
              </div>
            ))}
          </div>
        </Section>

        {/* ── Appearance ── */}
        <Section
          icon={Palette}
          title="Appearance"
          open={activeSection === 'appearance'}
          onToggle={() => setActiveSection(s => s === 'appearance' ? null : 'appearance')}
        >
          <div className="grid grid-cols-2 gap-3">
            {THEMES.map(t => {
              const active = (theme === t.id) || (!theme && t.id === 'dark')
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTheme(t.id)}
                  className={`relative rounded-xl overflow-hidden text-left transition-all active:scale-[0.97] ${
                    active ? 'ring-2 ring-offset-2' : 'hover:opacity-90'
                  }`}
                  style={active ? { '--tw-ring-offset-color': 'var(--bg)' } as React.CSSProperties : undefined}
                >
                  {/* Mini preview */}
                  <div className="h-16 p-2" style={{ background: t.bg }}>
                    <div className="w-full h-full rounded-lg p-1.5 flex flex-col gap-1" style={{ background: t.card }}>
                      <div className="w-8 h-1.5 rounded-full" style={{ background: t.accent }} />
                      <div className="w-12 h-1 rounded-full opacity-50" style={{ background: t.fg }} />
                      <div className="w-6 h-1 rounded-full opacity-30" style={{ background: t.fg }} />
                    </div>
                  </div>
                  {/* Label */}
                  <div className="px-2.5 py-2 flex items-center justify-between"
                    style={{ background: t.card, borderTop: `1px solid ${t.accent}22` }}>
                    <span className="text-xs font-semibold" style={{ color: t.fg }}>{t.label}</span>
                    {active && (
                      <div className="w-4 h-4 rounded-full flex items-center justify-center" style={{ background: t.accent }}>
                        <Check size={9} color="#fff" />
                      </div>
                    )}
                  </div>
                  {active && (
                    <div className="absolute inset-0 rounded-xl" style={{ boxShadow: `0 0 0 2px ${t.accent}` }} />
                  )}
                </button>
              )
            })}
          </div>
        </Section>

        {/* ── Change Password ── */}
        <Section
          icon={Lock}
          title="Change Password"
          open={activeSection === 'password'}
          onToggle={() => setActiveSection(s => s === 'password' ? null : 'password')}
        >
          <div className="space-y-3">
            <div>
              <label htmlFor="settings-current-pw" className="block text-xs font-medium mb-1.5" style={{ color: 'var(--fg-faint)' }}>Current Password</label>
              <div className="relative">
                <Input
                  id="settings-current-pw"
                  type={showCurrentPw ? 'text' : 'password'}
                  value={currentPassword}
                  onChange={e => setCurrentPassword(e.target.value)}
                  placeholder="Enter current password"
                  style={{ background: 'var(--bg-input)', borderColor: 'var(--border)', color: 'var(--fg)' }}
                  className="placeholder:opacity-40 focus:border-indigo-500/50 focus:ring-indigo-500/20 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPw(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 opacity-50 hover:opacity-80 transition-opacity"
                  style={{ color: 'var(--fg-faint)' }}
                >
                  {showCurrentPw ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>
            <div>
              <label htmlFor="settings-new-pw" className="block text-xs font-medium mb-1.5" style={{ color: 'var(--fg-faint)' }}>New Password</label>
              <div className="relative">
                <Input
                  id="settings-new-pw"
                  type={showNewPw ? 'text' : 'password'}
                  value={newPassword}
                  onChange={e => setNewPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  style={{ background: 'var(--bg-input)', borderColor: 'var(--border)', color: 'var(--fg)' }}
                  className="placeholder:opacity-40 focus:border-indigo-500/50 focus:ring-indigo-500/20 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPw(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 opacity-50 hover:opacity-80 transition-opacity"
                  style={{ color: 'var(--fg-faint)' }}
                >
                  {showNewPw ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
              {newPassword.length > 0 && newPassword.length < 8 && (
                <p className="text-[10px] mt-1 text-red-400">Password must be at least 8 characters</p>
              )}
            </div>
            <div>
              <label htmlFor="settings-confirm-pw" className="block text-xs font-medium mb-1.5" style={{ color: 'var(--fg-faint)' }}>Confirm New Password</label>
              <div className="relative">
                <Input
                  id="settings-confirm-pw"
                  type={showConfirmPw ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  style={{ background: 'var(--bg-input)', borderColor: 'var(--border)', color: 'var(--fg)' }}
                  className="placeholder:opacity-40 focus:border-indigo-500/50 focus:ring-indigo-500/20 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPw(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 opacity-50 hover:opacity-80 transition-opacity"
                  style={{ color: 'var(--fg-faint)' }}
                >
                  {showConfirmPw ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
              {confirmPassword.length > 0 && newPassword !== confirmPassword && (
                <p className="text-[10px] mt-1 text-red-400">Passwords do not match</p>
              )}
            </div>
          </div>

          <button
            onClick={handleChangePassword}
            disabled={changingPassword}
            className="mt-4 w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white text-sm font-semibold active:scale-[0.98] transition-all disabled:opacity-60"
          >
            <Lock size={15} />
            {changingPassword ? 'Changing Password...' : 'Change Password'}
          </button>
        </Section>

        {/* ── Data & Privacy ── */}
        <Section
          icon={FileDown}
          title="Data & Privacy"
          open={activeSection === 'data'}
          onToggle={() => setActiveSection(s => s === 'data' ? null : 'data')}
        >
          <p className="text-xs mb-4" style={{ color: 'var(--fg-dim)' }}>
            Download a copy of all your data including profile, courses, assignments, exams, and study sessions.
          </p>
          <button
            onClick={handleExportData}
            disabled={exporting}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white text-sm font-semibold active:scale-[0.98] transition-all disabled:opacity-60"
          >
            <Download size={15} />
            {exporting ? 'Exporting...' : 'Export My Data'}
          </button>
        </Section>

        {/* ── Plan & Upgrade ── */}
        <div ref={upgradeRef} className="rounded-2xl overflow-hidden border border-indigo-500/20"
          style={{ background: 'var(--bg-card)' }}>
          <div className="px-5 py-4 border-b border-indigo-500/10 flex items-center justify-between"
            style={{ background: 'linear-gradient(135deg, rgba(99,102,241,0.1) 0%, rgba(139,92,246,0.05) 100%)' }}>
            <div className="flex items-center gap-2.5">
              <Zap size={15} className="text-indigo-400" />
              <span className="font-semibold" style={{ color: 'var(--fg)' }}>Your Plan</span>
            </div>
            <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${plan === 'pro' ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30' : 'border'}`}
              style={plan !== 'pro' ? { background: 'var(--bg-surface)', color: 'var(--fg-dim)', borderColor: 'var(--border)' } : undefined}>
              {plan === 'pro' ? 'Syllo Pro' : 'Free'}
            </span>
          </div>

          {plan === 'pro' ? (
            <div className="p-5 space-y-3">
              <div className="flex items-center gap-3">
                <CheckCircle2 size={18} className="text-emerald-400 shrink-0" />
                <div>
                  <p className="text-sm font-semibold" style={{ color: 'var(--fg)' }}>You&apos;re on Syllo Pro</p>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--fg-faint)' }}>Unlimited AI credits · All features unlocked</p>
                </div>
              </div>
              {hasStripeSubscription ? (
                <button
                  onClick={handleManageBilling}
                  disabled={managingBilling}
                  className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold transition-all active:scale-[0.98] border disabled:opacity-60"
                  style={{ background: 'var(--bg-surface)', borderColor: 'var(--border)', color: 'var(--fg-dim)' }}
                >
                  {managingBilling ? 'Opening...' : 'Manage Subscription'}
                </button>
              ) : (
                <p className="text-xs text-center py-1" style={{ color: 'var(--fg-faint)' }}>
                  You&apos;re on a free trial — enjoy Pro until it expires!
                </p>
              )}
            </div>
          ) : (
            <div className="p-5 space-y-4">
              {/* Pro pricing card */}
              <div className="rounded-xl p-5 border border-indigo-500/25 relative overflow-hidden"
                style={{ background: 'linear-gradient(135deg, rgba(99,102,241,0.08) 0%, rgba(139,92,246,0.04) 100%)' }}>
                <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 rounded-full -translate-y-1/2 translate-x-1/2 blur-xl pointer-events-none" />
                <div className="flex items-center justify-between mb-3 relative">
                  <p className="text-indigo-400 font-bold text-base">Syllo Pro</p>
                  <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-indigo-500/15 text-indigo-400 border border-indigo-500/25">
                    POPULAR
                  </span>
                </div>
                <div className="flex items-baseline gap-2.5 mb-2 relative">
                  <span className="text-3xl font-black" style={{ color: 'var(--fg)' }}>$20</span>
                  <span className="text-sm" style={{ color: 'var(--fg-faint)' }}>/mo</span>
                </div>
                <p className="text-xs mb-4" style={{ color: 'var(--fg-faint)' }}>
                  Unlimited AI credits · All Pro features included
                </p>
                <div className="space-y-1.5 text-xs">
                  {['Unlimited AI credits', 'PDF & slides upload', 'Quiz generator', 'Revision sheets', 'Panic Mode', 'Teaching Mode + Voice', 'Progress tracking'].map(f => (
                    <div key={f} className="flex items-center gap-2" style={{ color: 'var(--fg-dim)' }}>
                      <Check size={10} className="text-indigo-400 shrink-0" /> {f}
                    </div>
                  ))}
                </div>
              </div>

              <button
                onClick={handleStripeCheckout}
                disabled={checkingOut}
                className="w-full flex items-center justify-center gap-2.5 py-3.5 rounded-xl font-bold text-sm text-white transition-all active:scale-[0.98] disabled:opacity-60"
                style={{ background: 'linear-gradient(135deg, #6366f1 0%, #7c3aed 100%)', boxShadow: '0 0 0 1px rgba(99,102,241,0.3), 0 8px 20px -4px rgba(99,102,241,0.3)' }}
              >
                <Zap size={16} />
                {checkingOut ? 'Redirecting to checkout...' : 'Get Pro — $20/month'}
              </button>
              <p className="text-center text-[10px]" style={{ color: 'var(--fg-faint)' }}>Introductory price · Secure payment via Stripe · Cancel anytime</p>
            </div>
          )}
        </div>

        {/* ── Danger Zone ── */}
        <div className="rounded-2xl overflow-hidden border border-red-500/15" style={{ background: 'var(--bg-card)' }}>
          <button
            type="button"
            onClick={() => setActiveSection(s => s === 'danger' ? null : 'danger')}
            className="w-full flex items-center gap-3 px-5 py-4 text-left transition-colors hover:opacity-80 active:opacity-70"
          >
            <div className="w-8 h-8 rounded-lg bg-red-500/10 border border-red-500/20 flex items-center justify-center shrink-0">
              <AlertTriangle size={15} className="text-red-400" />
            </div>
            <span className="font-semibold flex-1 text-red-400">Danger Zone</span>
            <ChevronRight
              size={16}
              className={`transition-transform duration-200 text-red-400/50 ${activeSection === 'danger' ? 'rotate-90' : ''}`}
            />
          </button>
          {activeSection === 'danger' && (
            <div className="px-5 pb-5 pt-4" style={{ borderTop: '1px solid rgba(239,68,68,0.1)' }}>
              <p className="text-xs mb-4" style={{ color: 'var(--fg-dim)' }}>
                Permanently delete your account and all associated data. This action cannot be undone.
              </p>
              <button
                onClick={async () => {
                  const confirmed = prompt('Type DELETE to confirm account deletion')
                  if (confirmed !== 'DELETE') return
                  try {
                    const res = await fetch('/api/auth/delete-account', { method: 'POST' })
                    if (!res.ok) {
                      const data = await res.json().catch(() => ({}))
                      toast.error(data.error || 'Failed to delete account')
                      return
                    }
                    toast.success('Account deleted')
                    window.location.href = '/'
                  } catch {
                    toast.error('Failed to delete account')
                  }
                }}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm font-semibold active:scale-[0.98] transition-all hover:bg-red-500/15"
              >
                <Trash2 size={15} />
                Delete My Account
              </button>
            </div>
          )}
        </div>

        {/* App version */}
        <p className="text-center text-xs pb-2" style={{ color: 'var(--fg-faint)' }}>Syllo v1.0</p>
      </div>
    </div>
  )
}

// ── Collapsible Section ──
function Section({
  icon: Icon,
  title,
  children,
  open,
  onToggle,
}: {
  icon: React.ElementType
  title: string
  children: React.ReactNode
  open: boolean
  onToggle: () => void
}) {
  return (
    <div className="rounded-2xl overflow-hidden" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
      <button
        type="button"
        onClick={onToggle}
        className="w-full flex items-center gap-3 px-5 py-4 text-left transition-colors hover:opacity-80 active:opacity-70"
      >
        <div className="w-8 h-8 rounded-lg bg-indigo-500/15 border border-indigo-500/20 flex items-center justify-center shrink-0">
          <Icon size={15} className="text-indigo-400" />
        </div>
        <span className="font-semibold flex-1" style={{ color: 'var(--fg)' }}>{title}</span>
        <ChevronRight
          size={16}
          className={`transition-transform duration-200 ${open ? 'rotate-90' : ''}`}
          style={{ color: 'var(--fg-faint)' }}
        />
      </button>
      {open && (
        <div className="px-5 pb-5 pt-4" style={{ borderTop: '1px solid var(--border-sub)' }}>
          {children}
        </div>
      )}
    </div>
  )
}
