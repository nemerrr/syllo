'use client'

import { useState, useEffect } from 'react'
import { Card, CardHeader, CardContent, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import StudySession from '@/components/planner/StudySession'
import { Zap, Calendar, Clock, Loader2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'
import { formatDate } from '@/lib/utils'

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

export default function PlannerPage() {
  const [sessions, setSessions] = useState<Session[]>([])
  const [prioritized, setPrioritized] = useState<PrioritizedItem[]>([])
  const [generating, setGenerating] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const today = new Date().toISOString().split('T')[0]
      const { data } = await supabase
        .from('study_sessions')
        .select('*, courses(name, color)')
        .eq('user_id', user.id)
        .gte('scheduled_start', today)
        .order('scheduled_start')
        .limit(20)

      setSessions(data || [])
      setLoading(false)
    }
    load()
  }, [])

  async function generatePlan() {
    setGenerating(true)
    try {
      const res = await fetch('/api/planner', { method: 'POST' })
      const data = await res.json()
      setPrioritized(data.prioritizedItems || [])
      toast.success('Study plan generated!')
    } catch {
      toast.error('Failed to generate plan')
    } finally {
      setGenerating(false)
    }
  }

  async function updateSessionStatus(id: string, status: string) {
    const supabase = createClient()
    await supabase.from('study_sessions').update({ status }).eq('id', id)
    setSessions(prev => prev.map(s => s.id === id ? { ...s, status } : s))
    if (status === 'completed') toast.success('Session completed!')
  }

  const today = new Date()
  const todaySessions = sessions.filter(s => {
    const d = new Date(s.scheduled_start)
    return d.toDateString() === today.toDateString()
  })
  const upcoming = sessions.filter(s => {
    const d = new Date(s.scheduled_start)
    return d > today && d.toDateString() !== today.toDateString()
  })

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-zinc-100">Study Planner</h1>
          <p className="text-zinc-500 text-sm mt-1">AI-powered study schedule</p>
        </div>
        <Button onClick={generatePlan} disabled={generating} className="gap-2">
          {generating ? <Loader2 size={16} className="animate-spin" /> : <Zap size={16} />}
          Generate Plan
        </Button>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Today */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Calendar size={16} className="text-indigo-400" />
                <CardTitle>Today — {today.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="space-y-2">{[1,2].map(i => <div key={i} className="h-16 bg-zinc-800/50 rounded-xl animate-pulse" />)}</div>
              ) : todaySessions.length === 0 ? (
                <div className="text-center py-8">
                  <Clock size={28} className="text-zinc-700 mx-auto mb-2" />
                  <p className="text-zinc-500 text-sm">No sessions planned for today.</p>
                  <Button variant="ghost" size="sm" onClick={generatePlan} className="mt-2">Generate a plan</Button>
                </div>
              ) : (
                <div className="space-y-2">
                  {todaySessions.map(s => (
                    <StudySession
                      key={s.id}
                      session={s}
                      onStart={id => updateSessionStatus(id, 'in_progress')}
                      onComplete={id => updateSessionStatus(id, 'completed')}
                      onMiss={id => updateSessionStatus(id, 'missed')}
                    />
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Upcoming */}
          {upcoming.length > 0 && (
            <Card>
              <CardHeader><CardTitle>Upcoming Sessions</CardTitle></CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {upcoming.slice(0, 8).map(s => (
                    <div key={s.id} className="flex items-center gap-3 p-3 bg-zinc-800/20 rounded-lg">
                      <div className="w-1.5 h-10 rounded-full" style={{ backgroundColor: (s.courses as { color: string } | undefined)?.color || '#6366f1' }} />
                      <div className="flex-1">
                        <div className="text-sm font-medium text-zinc-200">{s.title}</div>
                        <div className="text-xs text-zinc-500">{formatDate(s.scheduled_start)}</div>
                      </div>
                      <Badge>{s.status}</Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Priority list */}
        <div>
          <Card>
            <CardHeader>
              <CardTitle>Priority Queue</CardTitle>
            </CardHeader>
            <CardContent>
              {prioritized.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-zinc-500 text-sm">Generate a plan to see your priority queue.</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {prioritized.slice(0, 8).map((item, i) => (
                    <div key={i} className="flex items-start gap-3 p-2.5 bg-zinc-800/30 rounded-lg">
                      <div className="w-5 h-5 rounded bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-[10px] font-bold text-indigo-400 flex-shrink-0 mt-0.5">
                        {i + 1}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-medium text-zinc-300 truncate">{item.title}</div>
                        <div className="text-[11px] text-zinc-500">{item.course}</div>
                      </div>
                      <Badge variant={item.label === 'critical' ? 'danger' : item.label === 'high' ? 'warning' : item.label === 'medium' ? 'info' : 'default'}>
                        {item.label}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
