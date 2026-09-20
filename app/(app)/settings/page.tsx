'use client'

import { useState, useEffect } from 'react'
import { Input } from '@/components/ui/input'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'
import {
  User, Brain, Clock, LogOut, CheckCircle2,
  GraduationCap, ChevronRight, Save, Moon, Sun, Sunrise, Sunset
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
  const [profile, setProfile] = useState<Profile>({
    full_name: '', university: '', major: '', year: 1, semester: '',
    study_preferences: DEFAULT_PREFS,
  })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)
  const [email, setEmail] = useState('')
  const [activeSection, setActiveSection] = useState<string | null>(null)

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
      }
      setLoading(false)
    }
    load()
  }, [])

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
            AI Tutor, Panic Mode, and smart recommendations run on Gemini 2.0 Flash.
          </p>
          <div className="space-y-3">
            {[
              { step: '1', text: 'Get your free key at aistudio.google.com → Get API Key' },
              { step: '2', text: 'Open Vercel → Project → Settings → Environment Variables' },
              { step: '3', text: 'Add GEMINI_API_KEY with your key' },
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
