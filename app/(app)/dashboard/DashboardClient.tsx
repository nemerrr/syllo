'use client'

import { useState } from 'react'
import { User } from '@supabase/supabase-js'
import { Card, CardHeader, CardContent, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { Brain, Zap, Clock, CalendarDays, BookOpen, CheckCircle2, AlertCircle, TrendingUp } from 'lucide-react'
import { formatDate, daysUntil } from '@/lib/utils'
import Link from 'next/link'

interface DashboardClientProps {
  user: User
  profile: {
    full_name?: string
    university?: string
    major?: string
    year?: number
    study_preferences?: { daily_hours?: number; session_length?: number }
  } | null
  courses: Array<{ id: string; name: string; code?: string; color: string; icon: string; difficulty: string; weekly_hours: number }>
  assignments: Array<{ id: string; title: string; due_date: string; importance: string; status: string; courses?: { name: string; color: string } }>
  exams: Array<{ id: string; title: string; exam_date: string; weight: number; courses?: { name: string; color: string } }>
  sessions: Array<{ id: string; title: string; scheduled_start: string; scheduled_end: string; status: string; courses?: { name: string; color: string } }>
}

function getGreeting() {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

function getDaysLabel(days: number) {
  if (days < 0) return 'Overdue'
  if (days === 0) return 'Due today'
  if (days === 1) return 'Tomorrow'
  return `${days}d left`
}

export default function DashboardClient({ user, profile, courses, assignments, exams, sessions }: DashboardClientProps) {
  const [aiRecommendation, setAiRecommendation] = useState<string | null>(null)
  const [aiLoading, setAiLoading] = useState(false)
  const [aiSteps, setAiSteps] = useState<string[]>([])

  const firstName = profile?.full_name?.split(' ')[0] || user.email?.split('@')[0] || 'Student'
  const todaySessions = sessions.filter(s => {
    const start = new Date(s.scheduled_start)
    const today = new Date()
    return start.toDateString() === today.toDateString()
  })

  const upcomingDeadlines = [
    ...assignments.map(a => ({
      id: a.id,
      title: a.title,
      type: 'assignment' as const,
      date: a.due_date,
      course: (a.courses as { name: string } | undefined)?.name || 'Unknown',
      color: (a.courses as { color: string } | undefined)?.color || '#6366f1',
      importance: a.importance,
    })),
    ...exams.map(e => ({
      id: e.id,
      title: e.title,
      type: 'exam' as const,
      date: e.exam_date,
      course: (e.courses as { name: string } | undefined)?.name || 'Unknown',
      color: (e.courses as { color: string } | undefined)?.color || '#6366f1',
      importance: 'high',
    }))
  ].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()).slice(0, 8)

  async function handleWhatShouldIDo() {
    setAiLoading(true)
    setAiRecommendation(null)
    setAiSteps([])

    const steps = ['Analyzing your courses...', 'Checking deadlines...', 'Calculating priorities...', 'Generating recommendation...']
    for (let i = 0; i < steps.length; i++) {
      await new Promise(r => setTimeout(r, 600))
      setAiSteps(prev => [...prev, steps[i]])
    }

    try {
      const res = await fetch('/api/ai/agent', { method: 'POST' })
      const data = await res.json()
      setAiRecommendation(data.recommendation || 'No recommendation available.')
    } catch {
      setAiRecommendation('Unable to get recommendation. Please check your API keys.')
    } finally {
      setAiLoading(false)
    }
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-zinc-100">
          {getGreeting()}, {firstName}
        </h1>
        <p className="text-zinc-500 text-sm mt-1">
          {profile?.university ? `${profile.university} · ` : ''}{new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
        </p>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-indigo-500/10 rounded-lg flex items-center justify-center">
              <BookOpen size={16} className="text-indigo-400" />
            </div>
            <div>
              <div className="text-xl font-bold text-zinc-100">{courses.length}</div>
              <div className="text-xs text-zinc-500">Active courses</div>
            </div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-amber-500/10 rounded-lg flex items-center justify-center">
              <AlertCircle size={16} className="text-amber-400" />
            </div>
            <div>
              <div className="text-xl font-bold text-zinc-100">{assignments.length}</div>
              <div className="text-xs text-zinc-500">Pending tasks</div>
            </div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-red-500/10 rounded-lg flex items-center justify-center">
              <CalendarDays size={16} className="text-red-400" />
            </div>
            <div>
              <div className="text-xl font-bold text-zinc-100">{exams.length}</div>
              <div className="text-xs text-zinc-500">Upcoming exams</div>
            </div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-emerald-500/10 rounded-lg flex items-center justify-center">
              <Clock size={16} className="text-emerald-400" />
            </div>
            <div>
              <div className="text-xl font-bold text-zinc-100">{todaySessions.length}</div>
              <div className="text-xs text-zinc-500">Sessions today</div>
            </div>
          </div>
        </Card>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Left column */}
        <div className="lg:col-span-2 space-y-6">
          {/* What Should I Do Now */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 bg-indigo-500 rounded-lg flex items-center justify-center">
                  <Brain size={14} className="text-white" />
                </div>
                <CardTitle>What should I do now?</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              {!aiRecommendation && !aiLoading && (
                <div className="text-center py-6">
                  <p className="text-zinc-400 text-sm mb-4">
                    Let AI analyze your deadlines, priorities, and energy to tell you exactly what to work on.
                  </p>
                  <Button onClick={handleWhatShouldIDo} className="gap-2">
                    <Zap size={14} />
                    Analyze My Day
                  </Button>
                </div>
              )}

              {aiLoading && (
                <div className="py-4 space-y-2">
                  {aiSteps.map((step, i) => (
                    <div key={i} className="flex items-center gap-2 text-sm">
                      <CheckCircle2 size={14} className="text-indigo-400" />
                      <span className="text-zinc-400">{step}</span>
                    </div>
                  ))}
                  {aiSteps.length < 4 && (
                    <div className="flex items-center gap-2 text-sm">
                      <div className="w-3.5 h-3.5 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin" />
                      <span className="text-zinc-500">Thinking...</span>
                    </div>
                  )}
                </div>
              )}

              {aiRecommendation && (
                <div>
                  <div className="bg-indigo-500/5 border border-indigo-500/20 rounded-xl p-4 text-sm text-zinc-300 leading-relaxed whitespace-pre-wrap">
                    {aiRecommendation}
                  </div>
                  <Button variant="ghost" size="sm" onClick={handleWhatShouldIDo} className="mt-3">
                    Refresh analysis
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Upcoming Deadlines */}
          <Card>
            <CardHeader>
              <CardTitle>Upcoming Deadlines</CardTitle>
            </CardHeader>
            <CardContent>
              {upcomingDeadlines.length === 0 ? (
                <div className="text-center py-8">
                  <CheckCircle2 size={32} className="text-emerald-400 mx-auto mb-2" />
                  <p className="text-zinc-400 text-sm">No upcoming deadlines. You&apos;re all clear!</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {upcomingDeadlines.map(item => {
                    const days = daysUntil(item.date)
                    return (
                      <div key={item.id} className="flex items-center gap-3 p-3 rounded-lg hover:bg-zinc-800/50 transition-colors">
                        <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: item.color }} />
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium text-zinc-200 truncate">{item.title}</div>
                          <div className="text-xs text-zinc-500">{item.course} · {formatDate(item.date)}</div>
                        </div>
                        <div className="flex items-center gap-2 flex-shrink-0">
                          <Badge variant={item.type === 'exam' ? 'danger' : 'default'}>
                            {item.type}
                          </Badge>
                          <span className={`text-xs font-medium ${days <= 2 ? 'text-red-400' : days <= 5 ? 'text-amber-400' : 'text-zinc-400'}`}>
                            {getDaysLabel(days)}
                          </span>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right column */}
        <div className="space-y-6">
          {/* Today's Schedule */}
          <Card>
            <CardHeader>
              <CardTitle>Today&apos;s Schedule</CardTitle>
            </CardHeader>
            <CardContent>
              {todaySessions.length === 0 ? (
                <div className="text-center py-6">
                  <CalendarDays size={28} className="text-zinc-600 mx-auto mb-2" />
                  <p className="text-zinc-500 text-sm">No sessions planned today</p>
                  <Link href="/planner">
                    <Button variant="ghost" size="sm" className="mt-2">Plan your day</Button>
                  </Link>
                </div>
              ) : (
                <div className="space-y-2">
                  {todaySessions.map(session => {
                    const start = new Date(session.scheduled_start)
                    const end = new Date(session.scheduled_end)
                    return (
                      <div key={session.id} className="flex items-start gap-3 p-2.5 rounded-lg bg-zinc-800/30">
                        <div className="w-1.5 h-full min-h-[40px] rounded-full flex-shrink-0" style={{ backgroundColor: (session.courses as { color: string } | undefined)?.color || '#6366f1' }} />
                        <div>
                          <div className="text-sm font-medium text-zinc-200">{session.title}</div>
                          <div className="text-xs text-zinc-500">
                            {start.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })} — {end.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Courses */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Your Courses</CardTitle>
                <Link href="/courses">
                  <Button variant="ghost" size="sm">View all</Button>
                </Link>
              </div>
            </CardHeader>
            <CardContent>
              {courses.length === 0 ? (
                <div className="text-center py-6">
                  <BookOpen size={28} className="text-zinc-600 mx-auto mb-2" />
                  <p className="text-zinc-500 text-sm">No courses yet</p>
                  <Link href="/courses">
                    <Button variant="ghost" size="sm" className="mt-2">Add a course</Button>
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {courses.slice(0, 5).map(course => (
                    <Link key={course.id} href={`/courses/${course.id}`}>
                      <div className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-zinc-800/50 transition-colors cursor-pointer">
                        <div className="w-8 h-8 rounded-lg flex items-center justify-center text-sm flex-shrink-0" style={{ backgroundColor: course.color + '20', border: `1px solid ${course.color}40` }}>
                          {course.icon}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium text-zinc-200 truncate">{course.name}</div>
                          <div className="text-xs text-zinc-500">{course.weekly_hours}h/week</div>
                        </div>
                        <Badge variant={course.difficulty === 'hard' ? 'danger' : course.difficulty === 'medium' ? 'warning' : 'success'}>
                          {course.difficulty}
                        </Badge>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Progress overview */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <TrendingUp size={16} className="text-indigo-400" />
                <CardTitle>Quick Stats</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="text-zinc-400">Assignments due soon</span>
                    <span className="text-zinc-300">{assignments.filter(a => daysUntil(a.due_date) <= 7).length}</span>
                  </div>
                  <Progress value={Math.min(100, assignments.filter(a => daysUntil(a.due_date) <= 7).length * 20)} indicatorClassName="bg-amber-500" />
                </div>
                <div>
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="text-zinc-400">Exams this month</span>
                    <span className="text-zinc-300">{exams.filter(e => daysUntil(e.exam_date) <= 30).length}</span>
                  </div>
                  <Progress value={Math.min(100, exams.filter(e => daysUntil(e.exam_date) <= 30).length * 25)} indicatorClassName="bg-red-500" />
                </div>
                <div>
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="text-zinc-400">Sessions this week</span>
                    <span className="text-zinc-300">{sessions.filter(s => daysUntil(s.scheduled_start) <= 7).length}</span>
                  </div>
                  <Progress value={Math.min(100, sessions.filter(s => daysUntil(s.scheduled_start) <= 7).length * 15)} indicatorClassName="bg-emerald-500" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
