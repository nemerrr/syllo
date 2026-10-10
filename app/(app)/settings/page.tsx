'use client'

import { useState, useEffect, useRef } from 'react'
import { useSearchParams } from 'next/navigation'
import { Input } from '@/components/ui/input'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'
import {
  User, Brain, Clock, LogOut, CheckCircle2,
  GraduationCap, ChevronRight, Save, Moon, Sun, Sunrise, Sunset,
  Zap, MessageCircle, Check, X, Copy, Smartphone
} from 'lucide-react'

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
  { id: 'morning', label: 'Morning', icon: Sunrise, time: '6–12am' },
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
  const searchParams = useSearchParams()
  const upgradeRef = useRef<HTMLDivElement>(null)
  const [profile, setProfile] = useState<Profile>({
    full_name: '', university: '', major: '', year: 1, semester: '',
    study_preferences: DEFAULT_PREFS,
  })
  const [plan, setPlan] = useState('free')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)
  const [email, setEmail] = useState('')
  const [activeSection, setActiveSection] = useState<string | null>(null)
  const [showWhish, setShowWhish] = useState(false)
  const [copiedWhish, setCopiedWhish] = useState(false)

  useEffect(() => {
    async function load() {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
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
      }
      setLoading(false)
    }
    load()
  }, [])

  useEffect(() => {
    if (searchParams.get('upgrade') === '1' && upgradeRef.current) {
      setTimeout(() => upgradeRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 400)
    }
  }, [searchParams, loading])

  function update(field: string, value: string | number) {
    setProfile(prev => ({ ...prev, [field]: value }))
  }

  function updatePref(field: string, value: number | string[]) {
    setProfile(prev => ({ ...prev, study_preferences: { ...prev.study_preferences, [field]: value } }))
  }

  async function saveProfile() {
    setSaving(true)
    try {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      const { error } = await supabase.from('student_profiles').upsert({
        user_id: user.id, ...profile, updated_at: new Date().toISOString(),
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
    const supabase = createClient()
    await supabase.auth.signOut()
    window.location.href = '/login'
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-950 p-4 sm:p-6">
        <div className="max-w-lg mx-auto space-y-4">
          <div className="h-36 bg-zinc-900 rounded-2xl animate-pulse" />
          <div className="h-64 bg-zinc-900 rounded-2xl animate-pulse" />
          <div className="h-48 bg-zinc-900 rounded-2xl animate-pulse" />
        </div>
      </div>
    )
  }

  const initials = getInitials(profile.full_name, email)
  const prefs = profile.study_preferences

  return (
    <div className="min-h-screen bg-zinc-950 pb-28 lg:pb-10">
      <div className="max-w-lg mx-auto px-4 pt-6 sm:px-6 space-y-4">

        {/* ── Hero Profile Card ── */}
        <div className="relative overflow-hidden bg-gradient-to-br from-indigo-600/20 via-zinc-900 to-zinc-900 border border-indigo-500/20 rounded-2xl p-6">
          {/* Glow blob */}
          <div className="absolute -top-10 -right-10 w-40 h-40 bg-indigo-600/10 rounded-full blur-2xl pointer-events-none" />

          <div className="flex items-start gap-4 relative">
            {/* Large avatar */}
            <div className="w-16 h-16 bg-indigo-500 rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-500/30 shrink-0">
              <span className="text-xl font-black text-white tracking-tight">{initials}</span>
            </div>

            <div className="flex-1 min-w-0">
              <h2 className="text-lg font-bold text-zinc-100 truncate">
                {profile.full_name || 'Set your name'}
              </h2>
              <p className="text-sm text-zinc-400 truncate mt-0.5">{email}</p>
              {profile.university && (
                <div className="flex items-center gap-1.5 mt-2">
                  <GraduationCap size={12} className="text-indigo-400 shrink-0" />
                  <span className="text-xs text-zinc-500 truncate">{profile.university}</span>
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
              <label className="block text-xs font-medium text-zinc-500 mb-1.5">Full Name</label>
              <Input
                value={profile.full_name}
                onChange={e => update('full_name', e.target.value)}
                placeholder="Your full name"
                className="bg-zinc-800/60 border-zinc-700/60 text-zinc-100 placeholder:text-zinc-600 focus:border-indigo-500/50 focus:ring-indigo-500/20"
              />
            </div>
            <div className="col-span-2">
              <label className="block text-xs font-medium text-zinc-500 mb-1.5">Email</label>
              <Input
                value={email}
                disabled
                className="bg-zinc-800/30 border-zinc-800 text-zinc-600 cursor-not-allowed"
              />
            </div>
            <div className="col-span-2">
              <label className="block text-xs font-medium text-zinc-500 mb-1.5">University</label>
              <Input
                value={profile.university}
                onChange={e => update('university', e.target.value)}
                placeholder="Your university"
                className="bg-zinc-800/60 border-zinc-700/60 text-zinc-100 placeholder:text-zinc-600 focus:border-indigo-500/50 focus:ring-indigo-500/20"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-500 mb-1.5">Major</label>
              <Input
                value={profile.major}
                onChange={e => update('major', e.target.value)}
                placeholder="Computer Science"
                className="bg-zinc-800/60 border-zinc-700/60 text-zinc-100 placeholder:text-zinc-600 focus:border-indigo-500/50 focus:ring-indigo-500/20"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-500 mb-1.5">Year</label>
              <select
                value={profile.year}
                onChange={e => update('year', parseInt(e.target.value))}
                className="w-full bg-zinc-800/60 border border-zinc-700/60 rounded-lg px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:ring-1 focus:ring-indigo-500/50"
              >
                {[1,2,3,4,5,6].map(y => <option key={y} value={y}>Year {y}</option>)}
              </select>
            </div>
            <div className="col-span-2">
              <label className="block text-xs font-medium text-zinc-500 mb-1.5">Semester</label>
              <Input
                value={profile.semester}
                onChange={e => update('semester', e.target.value)}
                placeholder="Fall 2026"
                className="bg-zinc-800/60 border-zinc-700/60 text-zinc-100 placeholder:text-zinc-600 focus:border-indigo-500/50 focus:ring-indigo-500/20"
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
              <div key={field} className="bg-zinc-800/60 rounded-xl p-3 text-center">
                <div className="text-xl font-bold text-zinc-100">{value}<span className="text-xs text-zinc-500 ml-0.5">{unit}</span></div>
                <label className="block text-[10px] text-zinc-500 mt-1 mb-2">{label}</label>
                <input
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
            <label className="block text-xs font-medium text-zinc-500 mb-3">Preferred study times</label>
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
                        : 'bg-zinc-800/40 border-zinc-700/40 text-zinc-500 hover:text-zinc-300'
                    }`}
                  >
                    <Icon size={16} className={active ? 'text-indigo-400' : 'text-zinc-600'} />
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

        {/* ── AI Setup ── */}
        <Section
          icon={Brain}
          title="AI Features"
          open={activeSection === 'ai'}
          onToggle={() => setActiveSection(s => s === 'ai' ? null : 'ai')}
        >
          <p className="text-sm text-zinc-400 mb-4 leading-relaxed">
            AI Tutor, Panic Mode, and smart recommendations run on GPT-4o.
          </p>
          <div className="space-y-3">
            {[
              { step: '1', text: 'Get your key at platform.openai.com → API Keys' },
              { step: '2', text: 'Open Vercel → Project → Settings → Environment Variables' },
              { step: '3', text: 'Add OPENAI_API_KEY with your key' },
              { step: '4', text: 'Redeploy — AI features activate immediately' },
            ].map(s => (
              <div key={s.step} className="flex gap-3 items-start">
                <div className="w-5 h-5 rounded-full bg-indigo-500/20 border border-indigo-500/30 text-indigo-400 text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">{s.step}</div>
                <span className="text-sm text-zinc-400 leading-snug">{s.text}</span>
              </div>
            ))}
          </div>
          <div className="mt-4 flex items-center gap-2 px-3 py-2.5 bg-emerald-500/10 border border-emerald-500/20 rounded-xl">
            <CheckCircle2 size={14} className="text-emerald-400 shrink-0" />
            <span className="text-xs text-emerald-400">All other features work without AI</span>
          </div>
        </Section>

        {/* ── Plan & Upgrade ── */}
        <div ref={upgradeRef} className="rounded-2xl overflow-hidden border border-indigo-500/20"
          style={{ background: 'rgba(10,10,16,0.98)' }}>
          <div className="px-5 py-4 border-b border-indigo-500/10 flex items-center justify-between"
            style={{ background: 'linear-gradient(135deg, rgba(99,102,241,0.1) 0%, rgba(139,92,246,0.05) 100%)' }}>
            <div className="flex items-center gap-2.5">
              <Zap size={15} className="text-indigo-400" />
              <span className="font-semibold text-zinc-100">Your Plan</span>
            </div>
            <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${plan === 'plus' ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30' : 'bg-zinc-700/50 text-zinc-400 border border-zinc-600/30'}`}>
              {plan === 'plus' ? 'Syllo Plus' : 'Free'}
            </span>
          </div>

          {plan === 'plus' ? (
            <div className="p-5 flex items-center gap-3">
              <CheckCircle2 size={18} className="text-emerald-400 shrink-0" />
              <div>
                <p className="text-sm font-semibold text-zinc-100">You&apos;re on Syllo Plus</p>
                <p className="text-xs text-zinc-500 mt-0.5">50 AI credits/day · All features unlocked</p>
              </div>
            </div>
          ) : (
            <div className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl p-3 border border-zinc-700/50" style={{ background: 'rgba(255,255,255,0.02)' }}>
                  <p className="text-zinc-500 font-medium mb-2">Free</p>
                  {['10 credits/day', 'AI chat', 'Deadline tracker', 'Study planner'].map(f => (
                    <div key={f} className="flex items-center gap-1.5 text-zinc-500 mb-1">
                      <Check size={9} /> {f}
                    </div>
                  ))}
                </div>
                <div className="rounded-xl p-3 border border-indigo-500/25" style={{ background: 'rgba(99,102,241,0.06)' }}>
                  <p className="text-indigo-400 font-medium mb-2">Pro — $20/mo</p>
                  {['150 credits/day', 'PDF & slides upload', 'Quiz generator', 'Revision sheets', 'Panic Mode', 'Progress tracking'].map(f => (
                    <div key={f} className="flex items-center gap-1.5 text-zinc-300 mb-1">
                      <Check size={9} className="text-indigo-400" /> {f}
                    </div>
                  ))}
                </div>
              </div>

              {/* Whish payment modal */}
              {showWhish ? (
                <div className="rounded-2xl border border-indigo-500/30 p-4 space-y-3" style={{ background: 'rgba(99,102,241,0.06)' }}>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-indigo-300">Pay with Whish</span>
                    <button onClick={() => setShowWhish(false)} className="text-zinc-500 hover:text-zinc-300">
                      <X size={16} />
                    </button>
                  </div>
                  <div className="space-y-2 text-xs text-zinc-300 leading-relaxed">
                    <div className="flex items-center gap-2 p-2.5 rounded-lg bg-zinc-800 border border-zinc-700">
                      <Smartphone size={14} className="text-red-400 shrink-0" />
                      <span>Open Whish app → Send Money</span>
                    </div>
                    <div className="flex items-center justify-between p-2.5 rounded-lg bg-zinc-800 border border-zinc-700">
                      <span>Send <strong className="text-white">$20</strong> to: <strong className="text-white">71 813 883</strong></span>
                      <button
                        onClick={() => { navigator.clipboard.writeText('71813883'); setCopiedWhish(true); setTimeout(() => setCopiedWhish(false), 2000) }}
                        className="flex items-center gap-1 text-indigo-400 hover:text-indigo-300 ml-2 shrink-0"
                      >
                        <Copy size={12} /> {copiedWhish ? 'Copied!' : 'Copy'}
                      </button>
                    </div>
                    <div className="p-2.5 rounded-lg bg-zinc-800 border border-zinc-700">
                      Note: <strong className="text-white">Syllo Pro – {email}</strong>
                    </div>
                  </div>
                  <a
                    href={`https://wa.me/96171813883?text=Hi%2C%20I%20sent%20%2420%20on%20Whish%20for%20Syllo%20Pro.%20My%20email%3A%20${encodeURIComponent(email)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-sm text-white transition-all active:scale-95 bg-green-600 hover:bg-green-500"
                  >
                    <MessageCircle size={15} />
                    Confirm payment on WhatsApp
                  </a>
                  <p className="text-center text-[10px] text-zinc-600">Send payment screenshot → account activated within minutes</p>
                </div>
              ) : (
                <>
                  <button
                    onClick={() => setShowWhish(true)}
                    className="w-full flex items-center justify-center gap-2.5 py-3.5 rounded-xl font-bold text-sm text-white transition-all active:scale-[0.98]"
                    style={{ background: 'linear-gradient(135deg, #6366f1 0%, #7c3aed 100%)', boxShadow: '0 0 0 1px rgba(99,102,241,0.3), 0 8px 20px -4px rgba(99,102,241,0.3)' }}
                  >
                    <Zap size={16} />
                    Upgrade to Pro — $20/month
                  </button>
                  <p className="text-center text-[10px] text-zinc-600">Pay via Whish · Activated within minutes</p>
                </>
              )}
            </div>
          )}
        </div>

        {/* App version */}
        <p className="text-center text-xs text-zinc-700 pb-2">Syllo v1.0</p>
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
    <div className="bg-zinc-900 border border-zinc-800/80 rounded-2xl overflow-hidden">
      <button
        type="button"
        onClick={onToggle}
        className="w-full flex items-center gap-3 px-5 py-4 text-left transition-colors hover:bg-zinc-800/30 active:bg-zinc-800/50"
      >
        <div className="w-8 h-8 rounded-lg bg-indigo-500/15 border border-indigo-500/20 flex items-center justify-center shrink-0">
          <Icon size={15} className="text-indigo-400" />
        </div>
        <span className="font-semibold text-zinc-100 flex-1">{title}</span>
        <ChevronRight
          size={16}
          className={`text-zinc-600 transition-transform duration-200 ${open ? 'rotate-90' : ''}`}
        />
      </button>
      {open && (
        <div className="px-5 pb-5 border-t border-zinc-800/60 pt-4">
          {children}
        </div>
      )}
    </div>
  )
}
