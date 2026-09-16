'use client'

import { useState, useEffect } from 'react'
import { Zap, Clock, Calendar, Loader2, CheckCircle, Circle, BookOpen, AlertTriangle, ChevronRight } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'
import Link from 'next/link'

interface Session {
  id: string
  title: string
  scheduled_start: string
  scheduled_end: string
  status: string
  courses?: { name: string; color: string }
}

interface PrioritizedItem {
  title: string
  course: string
  type: string
  label: string
  priorityScore: number
  daysLeft: number
  estimatedHours: number
}

interface AIPlan {
  sessions: Array<{ title: string; duration: number; focus: string; priority: number }>
  rationale: string
  totalHours: number
}

const labelColors: Record<string, string> = {
  critical: 'bg-red-500/10 text-red-400 border border-red-500/20',
  high: 'bg-amber-500/10 text-amber-400 border border-amber-500/20',
  medium: 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20',
  low: 'bg-zinc-700/50 text-zinc-400 border border-zinc-600/30',
}

export default function PlannerPage() {
  const [sessions, setSessions] = useState<Session[]>([])
  const [prioritized, setPrioritized] = useState<PrioritizedItem[]>([])
  const [aiPlan, setAiPlan] = useState<AIPlan | null>(null)
  const [generating, setGenerating] = useState(false)
  const [loading, setLoading] = useState(true)
  const [hasCourses, setHasCourses] = useState(true)

  useEffect(() => {
    async function load() {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const today = new Date().toISOString().split('T')[0]
      const [sessionsRes, coursesRes] = await Promise.all([
        supabase.from('study_sessions').select('*, courses(name, color)').eq('user_id', user.id).gte('scheduled_start', today).order('scheduled_start').limit(20),
        supabase.from('courses').select('id').eq('user_id', user.id).eq('is_active', true).limit(1),
      ])

      setSessions(sessionsRes.data || [])
      setHasCourses((coursesRes.data || []).length > 0)
      setLoading(false)
    }
    load()
  }, [])

  async function generatePlan() {
    setGenerating(true)
    setAiPlan(null)
    setPrioritized([])
    try {
      const res = await fetch('/api/planner', { method: 'POST' })
      if (!res.ok) throw new Error('Failed')
      const data = await res.json()
      setPrioritized(data.prioritizedItems || [])
      setAiPlan(data.aiPlan || null)
      toast.success('Study plan generated!')
    } catch {
      toast.error('Failed to generate plan. Make sure you have courses and assignments added.')
    } finally {
      setGenerating(false)
    }
  }

  async function updateSessionStatus(id: string, status: string) {
    const supabase = createClient()
    await supabase.from('study_sessions').update({ status }).eq('id', id)
    setSessions(prev => prev.map(s => s.id === id ? { ...s, status } : s))
    if (status === 'completed') toast.success('Session marked complete!')
  }

  const today = new Date()
  const todaySessions = sessions.filter(s => new Date(s.scheduled_start).toDateString() === today.toDateString())
  const upcoming = sessions.filter(s => {
    const d = new Date(s.scheduled_start)
    return d > today && d.toDateString() !== today.toDateString()
  })

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-zinc-100">Study Planner</h1>
          <p className="text-zinc-500 text-sm mt-1">AI-powered study schedule based on your deadlines</p>
        </div>
        <button
          onClick={generatePlan}
          disabled={generating || !hasCourses}
          className="flex items-center gap-2 bg-indigo-500 hover:bg-indigo-400 disabled:opacity-50 disabled:cursor-not-allowed text-white px-5 py-2.5 rounded-xl font-semibold text-sm transition-all active:scale-[0.98]"
        >
          {generating
            ? <><Loader2 size={16} className="animate-spin" /> Generating...</>
            : <><Zap size={16} /> Generate Plan</>
          }
        </button>
      </div>

      {/* No courses warning */}
      {!loading && !hasCourses && (
        <div className="mb-6 bg-amber-500/5 border border-amber-500/20 rounded-2xl p-5 flex items-start gap-4">
          <AlertTriangle size={20} className="text-amber-400 shrink-0 mt-0.5" />
          <div>
            <div className="text-sm font-semibold text-amber-300 mb-1">Add courses first</div>
            <p className="text-sm text-zinc-400">To generate a study plan, you need at least one course with assignments or exams.</p>
            <Link href="/courses" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-indigo-400 hover:text-indigo-300">
              Add courses <ChevronRight size={14} />
            </Link>
          </div>
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">

          {/* AI Plan Result */}
          {(aiPlan || generating) && (
            <div className="bg-zinc-900 border border-indigo-500/20 rounded-2xl overflow-hidden">
              <div className="px-5 py-4 border-b border-zinc-800/50 flex items-center gap-2">
                <div className="w-6 h-6 bg-indigo-500/20 rounded-lg flex items-center justify-center">
                  <Zap size={12} className="text-indigo-400" />
                </div>
                <span className="text-sm font-semibold text-zinc-100">AI Study Plan</span>
              </div>

              {generating ? (
                <div className="p-6 space-y-3">
                  {['Analyzing your deadlines...', 'Scoring priorities...', 'Building your schedule...'].map((step, i) => (
                    <div key={i} className="flex items-center gap-3">
                      <Loader2 size={14} className="text-indigo-400 animate-spin shrink-0" />
                      <span className="text-sm text-zinc-400">{step}</span>
                    </div>
                  ))}
                </div>
              ) : aiPlan && (
                <div className="p-5 space-y-4">
                  {aiPlan.rationale && (
                    <p className="text-sm text-zinc-300 leading-relaxed border-l-2 border-indigo-500/40 pl-3">
                      {aiPlan.rationale}
                    </p>
                  )}
                  {aiPlan.totalHours > 0 && (
                    <div className="flex items-center gap-2 text-xs text-zinc-500">
                      <Clock size={12} />
                      <span>Estimated total: <strong className="text-zinc-300">{aiPlan.totalHours}h</strong></span>
                    </div>
                  )}
                  {aiPlan.sessions && aiPlan.sessions.length > 0 && (
                    <div className="space-y-2">
                      <div className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Suggested sessions</div>
                      {aiPlan.sessions.map((s, i) => (
                        <div key={i} className="flex items-start gap-3 bg-zinc-800/40 rounded-xl p-3">
                          <div className="w-6 h-6 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-xs font-bold text-indigo-400 shrink-0 mt-0.5">
                            {i + 1}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-medium text-zinc-200">{s.title}</div>
                            <div className="text-xs text-zinc-500 mt-0.5">{s.focus}</div>
                          </div>
                          <div className="text-xs text-zinc-500 shrink-0">{s.duration}m</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Today's sessions */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-zinc-800/50 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Calendar size={15} className="text-indigo-400" />
                <span className="text-sm font-semibold text-zinc-100">
                  Today — {today.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
                </span>
              </div>
              {todaySessions.length > 0 && (
                <span className="text-xs text-zinc-500">{todaySessions.filter(s => s.status === 'completed').length}/{todaySessions.length} done</span>
              )}
            </div>
            <div className="p-5">
              {loading ? (
                <div className="space-y-2">
                  {[1, 2].map(i => <div key={i} className="h-14 bg-zinc-800/50 rounded-xl animate-pulse" />)}
                </div>
              ) : todaySessions.length === 0 ? (
                <div className="text-center py-8">
                  <Clock size={28} className="text-zinc-700 mx-auto mb-2" />
                  <p className="text-zinc-500 text-sm">No study sessions scheduled for today.</p>
                  {hasCourses && (
                    <button onClick={generatePlan} disabled={generating} className="mt-3 text-sm text-indigo-400 hover:text-indigo-300 font-medium transition-colors">
                      Generate a plan →
                    </button>
                  )}
                </div>
              ) : (
                <div className="space-y-2">
                  {todaySessions.map(s => (
                    <div key={s.id} className="flex items-center gap-3 p-3 bg-zinc-800/40 rounded-xl">
                      <button
                        onClick={() => updateSessionStatus(s.id, s.status === 'completed' ? 'scheduled' : 'completed')}
                        className="shrink-0 transition-colors"
                      >
                        {s.status === 'completed'
                          ? <CheckCircle size={18} className="text-emerald-400" />
                          : <Circle size={18} className="text-zinc-600 hover:text-zinc-400" />
                        }
                      </button>
                      <div className="w-1 h-8 rounded-full shrink-0" style={{ background: (s.courses as { color: string } | undefined)?.color || '#6366f1' }} />
                      <div className="flex-1 min-w-0">
                        <div className={`text-sm font-medium truncate ${s.status === 'completed' ? 'line-through text-zinc-500' : 'text-zinc-200'}`}>
                          {s.title}
                        </div>
                        <div className="text-xs text-zinc-500">
                          {new Date(s.scheduled_start).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          {s.scheduled_end && ` — ${new Date(s.scheduled_end).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`}
                        </div>
                      </div>
                      {s.status === 'in_progress' && (
                        <span className="text-xs bg-indigo-500/10 text-indigo-400 px-2 py-0.5 rounded-full border border-indigo-500/20">In progress</span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Upcoming sessions */}
          {upcoming.length > 0 && (
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
              <div className="px-5 py-4 border-b border-zinc-800/50">
                <span className="text-sm font-semibold text-zinc-100">Upcoming Sessions</span>
              </div>
              <div className="divide-y divide-zinc-800/40">
                {upcoming.slice(0, 8).map(s => (
                  <div key={s.id} className="flex items-center gap-3 px-5 py-3">
                    <div className="w-1.5 h-8 rounded-full shrink-0" style={{ background: (s.courses as { color: string } | undefined)?.color || '#6366f1' }} />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-zinc-200 truncate">{s.title}</div>
                      <div className="text-xs text-zinc-500">
                        {new Date(s.scheduled_start).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                      </div>
                    </div>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${s.status === 'completed' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-zinc-800 text-zinc-400'}`}>
                      {s.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Priority Queue */}
        <div>
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden sticky top-6">
            <div className="px-5 py-4 border-b border-zinc-800/50">
              <span className="text-sm font-semibold text-zinc-100">Priority Queue</span>
            </div>
            <div className="p-4">
              {prioritized.length === 0 ? (
                <div className="text-center py-8">
                  <BookOpen size={24} className="text-zinc-700 mx-auto mb-2" />
                  <p className="text-zinc-500 text-sm leading-relaxed">
                    {hasCourses
                      ? 'Generate a plan to see your priority queue.'
                      : 'Add courses and assignments to build a priority queue.'}
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {prioritized.slice(0, 8).map((item, i) => (
                    <div key={i} className="flex items-start gap-2.5 p-3 bg-zinc-800/30 rounded-xl">
                      <div className="w-5 h-5 rounded-md bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-[10px] font-bold text-indigo-400 flex-shrink-0 mt-0.5">
                        {i + 1}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-medium text-zinc-200 truncate">{item.title}</div>
                        <div className="text-[11px] text-zinc-500 mt-0.5">{item.course}</div>
                        <div className="flex items-center gap-1.5 mt-1.5">
                          <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${labelColors[item.label] || labelColors.low}`}>
                            {item.label}
                          </span>
                          <span className="text-[10px] text-zinc-600">{item.daysLeft}d left</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
