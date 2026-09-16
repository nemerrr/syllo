'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'
import { User, Brain, Clock, LogOut, CheckCircle2 } from 'lucide-react'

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

export default function SettingsPage() {
  const [profile, setProfile] = useState<Profile>({
    full_name: '', university: '', major: '', year: 1, semester: '',
    study_preferences: DEFAULT_PREFS,
  })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [email, setEmail] = useState('')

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
      })
      if (error) throw error
      toast.success('Profile saved!')
    } catch {
      toast.error('Failed to save profile')
    } finally {
      setSaving(false)
    }
  }

  async function handleLogout() {
    const supabase = createClient()
    await supabase.auth.signOut()
    window.location.href = '/login'
  }

  if (loading) {
    return (
      <div className="p-6 max-w-2xl mx-auto space-y-4">
        {[1,2,3].map(i => <div key={i} className="h-48 bg-zinc-900 rounded-xl animate-pulse" />)}
      </div>
    )
  }

  const timesOptions = ['morning', 'afternoon', 'evening', 'night']

  return (
    <div className="p-4 sm:p-6 max-w-2xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-zinc-100">Settings</h1>
        <p className="text-zinc-500 text-sm mt-1">Manage your profile and study preferences</p>
      </div>

      <div className="space-y-5">
        {/* Profile */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <User size={16} className="text-indigo-400" />
            <span className="font-semibold text-zinc-100">Student Profile</span>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Full Name</label>
              <Input value={profile.full_name} onChange={e => update('full_name', e.target.value)} placeholder="Your full name" />
            </div>
            <div className="col-span-2">
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Email</label>
              <Input value={email} disabled className="opacity-40 cursor-not-allowed" />
            </div>
            <div className="col-span-2">
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">University</label>
              <Input value={profile.university} onChange={e => update('university', e.target.value)} placeholder="Your university" />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Major</label>
              <Input value={profile.major} onChange={e => update('major', e.target.value)} placeholder="Computer Science" />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Year</label>
              <select
                value={profile.year}
                onChange={e => update('year', parseInt(e.target.value))}
                className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              >
                {[1,2,3,4,5,6].map(y => <option key={y} value={y}>Year {y}</option>)}
              </select>
            </div>
            <div className="col-span-2">
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Semester</label>
              <Input value={profile.semester} onChange={e => update('semester', e.target.value)} placeholder="Fall 2026" />
            </div>
          </div>
        </div>

        {/* Study Preferences */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <Clock size={16} className="text-indigo-400" />
            <span className="font-semibold text-zinc-100">Study Preferences</span>
          </div>
          <div className="grid grid-cols-3 gap-3 mb-4">
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Daily hours</label>
              <Input type="number" value={profile.study_preferences.daily_hours} onChange={e => updatePref('daily_hours', parseInt(e.target.value))} min={1} max={12} />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Session (min)</label>
              <Input type="number" value={profile.study_preferences.session_length} onChange={e => updatePref('session_length', parseInt(e.target.value))} min={15} max={120} step={5} />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Break (min)</label>
              <Input type="number" value={profile.study_preferences.break_length} onChange={e => updatePref('break_length', parseInt(e.target.value))} min={5} max={30} step={5} />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-2">Preferred study times</label>
            <div className="flex gap-2 flex-wrap">
              {timesOptions.map(t => (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    const current = profile.study_preferences.preferred_times
                    const next = current.includes(t) ? current.filter(x => x !== t) : [...current, t]
                    updatePref('preferred_times', next)
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors capitalize ${
                    profile.study_preferences.preferred_times.includes(t)
                      ? 'bg-indigo-500/20 text-indigo-400 border border-indigo-500/30'
                      : 'bg-zinc-800 text-zinc-500 border border-zinc-700 hover:text-zinc-300'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* AI Setup */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <Brain size={16} className="text-indigo-400" />
            <span className="font-semibold text-zinc-100">AI Features Setup</span>
          </div>
          <p className="text-sm text-zinc-400 mb-4">AI Tutor, Panic Mode, and smart recommendations require an Anthropic API key configured on Vercel.</p>
          <div className="space-y-2.5">
            {[
              { step: '1', text: 'Get your free API key at', link: 'console.anthropic.com' },
              { step: '2', text: 'Go to your Vercel project → Settings → Environment Variables' },
              { step: '3', text: 'Add ANTHROPIC_API_KEY with your key value' },
              { step: '4', text: 'Click Redeploy to apply — AI features activate immediately' },
            ].map(s => (
              <div key={s.step} className="flex gap-3 text-sm">
                <div className="w-5 h-5 rounded-full bg-indigo-500/20 border border-indigo-500/30 text-indigo-400 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">{s.step}</div>
                <span className="text-zinc-400">{s.text} {s.link && <span className="text-indigo-400">{s.link}</span>}</span>
              </div>
            ))}
          </div>
          <div className="mt-4 flex items-center gap-2 text-xs text-zinc-500">
            <CheckCircle2 size={12} className="text-emerald-500" />
            All other features work without AI
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3">
          <Button onClick={saveProfile} disabled={saving} className="flex-1">
            {saving ? 'Saving...' : 'Save Profile'}
          </Button>
          <Button
            variant="outline"
            onClick={handleLogout}
            className="flex items-center gap-2 text-red-400 border-red-500/20 hover:bg-red-500/10 hover:text-red-300"
          >
            <LogOut size={16} />
            Sign Out
          </Button>
        </div>
      </div>
    </div>
  )
}
