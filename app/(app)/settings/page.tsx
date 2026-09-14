'use client'

import { useState, useEffect } from 'react'
import { Card, CardHeader, CardContent, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'
import { User, Brain, Clock } from 'lucide-react'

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
    full_name: '',
    university: '',
    major: '',
    year: 1,
    semester: '',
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
    setProfile(prev => ({
      ...prev,
      study_preferences: { ...prev.study_preferences, [field]: value }
    }))
  }

  async function saveProfile() {
    setSaving(true)
    try {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      const { error } = await supabase.from('student_profiles').upsert({
        user_id: user.id,
        ...profile,
        updated_at: new Date().toISOString(),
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
      <div className="p-6 max-w-2xl mx-auto">
        <div className="space-y-4">{[1,2,3].map(i => <div key={i} className="h-48 bg-zinc-900 rounded-xl animate-pulse" />)}</div>
      </div>
    )
  }

  const timesOptions = ['morning', 'afternoon', 'evening', 'night']

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-zinc-100">Settings</h1>
        <p className="text-zinc-500 text-sm mt-1">Manage your profile and preferences</p>
      </div>

      <div className="space-y-6">
        {/* Profile */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <User size={16} className="text-indigo-400" />
              <CardTitle>Student Profile</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <label className="block text-xs font-medium text-zinc-400 mb-1.5">Full Name</label>
                <Input value={profile.full_name} onChange={e => update('full_name', e.target.value)} placeholder="Your full name" />
              </div>
              <div className="col-span-2">
                <label className="block text-xs font-medium text-zinc-400 mb-1.5">Email</label>
                <Input value={email} disabled className="opacity-50" />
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
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  {[1,2,3,4,5,6].map(y => <option key={y} value={y}>Year {y}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1.5">Semester</label>
                <Input value={profile.semester} onChange={e => update('semester', e.target.value)} placeholder="Fall 2025" />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Study Preferences */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Clock size={16} className="text-indigo-400" />
              <CardTitle>Study Preferences</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1.5">Daily hours</label>
                <Input
                  type="number"
                  value={profile.study_preferences.daily_hours}
                  onChange={e => updatePref('daily_hours', parseInt(e.target.value))}
                  min={1} max={12}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1.5">Session length (min)</label>
                <Input
                  type="number"
                  value={profile.study_preferences.session_length}
                  onChange={e => updatePref('session_length', parseInt(e.target.value))}
                  min={15} max={120} step={5}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1.5">Break length (min)</label>
                <Input
                  type="number"
                  value={profile.study_preferences.break_length}
                  onChange={e => updatePref('break_length', parseInt(e.target.value))}
                  min={5} max={30} step={5}
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-2">Preferred study times</label>
              <div className="flex gap-2">
                {timesOptions.map(t => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => {
                      const current = profile.study_preferences.preferred_times
                      const next = current.includes(t)
                        ? current.filter(x => x !== t)
                        : [...current, t]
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
          </CardContent>
        </Card>

        {/* API Keys info */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Brain size={16} className="text-indigo-400" />
              <CardTitle>AI Configuration</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <div className="bg-zinc-800/50 rounded-xl p-4 text-sm space-y-2">
              <p className="text-zinc-300 font-medium">To enable AI features, add these to your <code className="text-indigo-400">.env.local</code>:</p>
              <div className="space-y-1 font-mono text-xs text-zinc-500">
                <div>NEXT_PUBLIC_SUPABASE_URL=your_url</div>
                <div>NEXT_PUBLIC_SUPABASE_ANON_KEY=your_key</div>
                <div>SUPABASE_SERVICE_ROLE_KEY=your_key</div>
                <div>ANTHROPIC_API_KEY=your_key</div>
                <div>OPENAI_API_KEY=your_key</div>
              </div>
              <p className="text-zinc-500 text-xs mt-3">
                Get your Anthropic API key at <span className="text-indigo-400">console.anthropic.com</span> and OpenAI key at <span className="text-indigo-400">platform.openai.com</span>
              </p>
            </div>
          </CardContent>
        </Card>

        <div className="flex gap-4">
          <Button onClick={saveProfile} disabled={saving} className="flex-1">
            {saving ? 'Saving...' : 'Save Changes'}
          </Button>
          <Button variant="destructive" onClick={handleLogout}>
            Sign Out
          </Button>
        </div>
      </div>
    </div>
  )
}
