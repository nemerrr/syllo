'use client'

import { useState } from 'react'
import { formatDate, daysUntil, formatMinutes } from '@/lib/utils'
import { BookOpen, Clock, AlertCircle, Zap, TrendingUp, Calendar, ChevronRight, Loader2, CheckCircle2, Circle, X } from 'lucide-react'
import Link from 'next/link'

interface Props {
  user: { id: string; email?: string }
  profile: { full_name?: string; university?: string; major?: string } | null
  courses: Array<{ id: string; name: string; code?: string; color?: string; icon?: string; difficulty?: string; weekly_hours?: number }>
  assignments: Array<{ id: string; title: string; due_date: string; importance?: string; status: string; courses?: { name?: string; color?: string } }>
  exams: Array<{ id: string; title: string; exam_date: string; weight?: number; courses?: { name?: string; color?: string } }>
  sessions: Array<{ id: string; title: string; scheduled_start: string; scheduled_end?: string; status: string; courses?: { name?: string; color?: string } }>
}

function getGreeting() {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

export default function DashboardClient({ user, profile, courses, assignments, exams, sessions }: Props) {
  const [hideChecklist, setHideChecklist] = useState(false)
  const [loading, setLoading] = useState(false)
  const [recommendation, setRecommendation] = useState<{
    title: string
    course: string
    type: string
    priorityScore: number
    daysLeft: number
    estimatedMinutes: number
    label: string
  } | null>(null)
  const [reason, setReason] = useState('')
  const [checkSteps, setCheckSteps] = useState<string[]>([])

  const name = profile?.full_name?.split(' ')[0] || user?.email?.split('@')[0] || 'Student'

  const urgentItems = [
    ...exams.filter(e => daysUntil(e.exam_date) <= 7).map(e => ({
      type: 'exam', title: (e.courses?.name || 'Unknown') + ' Exam', subtitle: e.title, daysLeft: daysUntil(e.exam_date), color: e.courses?.color || '#6366f1',
    })),
    ...assignments.filter(a => daysUntil(a.due_date) <= 3).map(a => ({
      type: 'assignment', title: a.title, subtitle: a.courses?.name || 'Unknown', daysLeft: daysUntil(a.due_date), color: a.courses?.color || '#6366f1',
    })),
  ].sort((a, b) => a.daysLeft - b.daysLeft).slice(0, 4)

  async function runAgent() {
    setLoading(true)
    setRecommendation(null)
    setReason('')
    const steps = ['Checking deadlines', 'Checking exams', 'Analyzing your progress', 'Checking weak topics', 'Building recommendation']
    setCheckSteps([])

    for (let i = 0; i < steps.length; i++) {
      await new Promise(r => setTimeout(r, 400))
      setCheckSteps(prev => [...prev, steps[i]])
    }

    try {
      const res = await fetch('/api/ai/agent', { method: 'POST' })
      const data = await res.json()
      setRecommendation(data.recommendation)
      setReason(data.reason || data.message || '')
    } catch {
      setReason('Could not reach AI service. Try again.')
    }
    setLoading(false)
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold text-zinc-100 tracking-tight">
          {getGreeting()}, {name}.
        </h1>
        <p className="text-zinc-500 mt-1">
          {courses.length === 0
            ? 'Start by adding your courses.'
            : `You have ${courses.length} course${courses.length !== 1 ? 's' : ''} this semester.`}
        </p>
      </div>

      {/* Getting Started Checklist */}
      {!hideChecklist && (() => {
        const hasCourse = courses.length > 0
        const hasDeadlines = assignments.length > 0 || exams.length > 0
        const allDone = hasCourse && hasDeadlines
        if (allDone) return null
        const steps = [
          {
            done: hasCourse,
            label: 'Add your courses',
            desc: 'Start by adding all your courses for this semester',
            href: '/courses',
            cta: 'Add course',
          },
          {
            done: hasDeadlines,
            label: 'Add assignments & exams',
            desc: 'Click into a course → Overview → add your deadlines',
            href: courses[0] ? `/courses/${courses[0].id}` : '/courses',
            cta: 'Open course',
          },
          {
            done: false,
            label: 'Upload course materials',
            desc: 'Add your syllabus or lecture notes so the AI Tutor can help you',
            href: courses[0] ? `/courses/${courses[0].id}` : '/courses',
            cta: 'Upload docs',
          },
          {
            done: false,
            label: 'Ask your AI Tutor',
            desc: 'Get instant answers based on your own course materials',
            href: '/ai',
            cta: 'Try AI Tutor',
          },
        ]
        const completedCount = steps.filter(s => s.done).length
        return (
          <div className="mb-6 bg-zinc-900 border border-indigo-500/20 rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-zinc-800/60 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex gap-1">
                  {steps.map((s, i) => (
                    <div key={i} className={`h-1.5 w-8 rounded-full transition-colors ${s.done ? 'bg-indigo-500' : 'bg-zinc-700'}`} />
                  ))}
                </div>
                <span className="text-sm font-semibold text-zinc-300">
                  Getting started — {completedCount}/{steps.length} done
                </span>
              </div>
              <button onClick={() => setHideChecklist(true)} className="text-zinc-600 hover:text-zinc-400 transition-colors">
                <X size={16} />
              </button>
            </div>
            <div className="divide-y divide-zinc-800/40">
              {steps.map((step, i) => (
                <div key={i} className={`flex items-center gap-4 px-6 py-4 ${step.done ? 'opacity-50' : ''}`}>
                  {step.done
                    ? <CheckCircle2 size={20} className="text-indigo-400 shrink-0" />
                    : <Circle size={20} className="text-zinc-600 shrink-0" />
                  }
                  <div className="flex-1 min-w-0">
                    <div className={`text-sm font-semibold ${step.done ? 'line-through text-zinc-500' : 'text-zinc-200'}`}>{step.label}</div>
                    {!step.done && <div className="text-xs text-zinc-500 mt-0.5">{step.desc}</div>}
                  </div>
                  {!step.done && (
                    <Link href={step.href} className="shrink-0 text-xs font-semibold text-indigo-400 hover:text-indigo-300 bg-indigo-500/10 hover:bg-indigo-500/20 px-3 py-1.5 rounded-lg transition-all">
                      {step.cta} →
                    </Link>
                  )}
                </div>
              ))}
            </div>
          </div>
        )
      })()}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left column */}
        <div className="lg:col-span-2 space-y-6">
          {/* WHAT SHOULD I DO NOW */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
            <div className="px-6 pt-6 pb-4 border-b border-zinc-800/50">
              <div className="flex items-center gap-2 mb-1">
                <Zap size={16} className="text-indigo-400" />
                <span className="text-xs font-semibold text-indigo-400 uppercase tracking-wider">AI Priority Engine</span>
              </div>
              <h2 className="text-lg font-bold text-zinc-100">What should I do now?</h2>
            </div>

            <div className="p-6">
              {!loading && !recommendation && !reason && (
                <div className="text-center py-6">
                  <p className="text-zinc-500 text-sm mb-6">Syllo will analyze your deadlines, exams, and progress to tell you exactly what needs your attention.</p>
                  <button
                    onClick={runAgent}
                    className="bg-indigo-500 hover:bg-indigo-600 text-white px-8 py-3 rounded-xl font-semibold text-sm transition-all duration-150 active:scale-[0.98]"
                  >
                    Analyze My Academic State
                  </button>
                </div>
              )}

              {loading && (
                <div className="py-4 space-y-2">
                  {checkSteps.map((step, i) => (
                    <div key={i} className="flex items-center gap-3 text-sm">
                      <div className="w-4 h-4 rounded-full bg-indigo-500/20 border border-indigo-500/40 flex items-center justify-center">
                        <div className="w-1.5 h-1.5 rounded-full bg-indigo-400" />
                      </div>
                      <span className="text-zinc-400">{step}</span>
                    </div>
                  ))}
                  {checkSteps.length < 5 && (
                    <div className="flex items-center gap-3 text-sm">
                      <Loader2 size={16} className="text-indigo-400 animate-spin" />
                      <span className="text-zinc-500">Processing...</span>
                    </div>
                  )}
                </div>
              )}

              {!loading && recommendation && (
                <div>
                  <div className="bg-indigo-500/5 border border-indigo-500/20 rounded-xl p-5 mb-4">
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <div className="text-xs font-semibold text-indigo-400 uppercase tracking-wider mb-1">{recommendation.type === 'exam' ? 'Exam Prep' : 'Assignment'}</div>
                        <div className="text-xl font-bold text-zinc-100">{recommendation.title}</div>
                        <div className="text-sm text-zinc-400 mt-0.5">{recommendation.course}</div>
                      </div>
                      <div className="text-right">
                        <div className="text-2xl font-bold text-indigo-400">{recommendation.priorityScore}</div>
                        <div className="text-xs text-zinc-500">priority score</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-4 text-sm">
                      <span className="flex items-center gap-1.5 text-zinc-400"><Clock size={13} /> {formatMinutes(recommendation.estimatedMinutes)}</span>
                      <span className="flex items-center gap-1.5 text-zinc-400"><Calendar size={13} /> {recommendation.daysLeft} day{recommendation.daysLeft !== 1 ? 's' : ''} left</span>
                    </div>
                  </div>

                  {reason && (
                    <div className="text-sm text-zinc-400 leading-relaxed mb-4 border-l-2 border-zinc-700 pl-4">
                      {reason.slice(0, 300)}{reason.length > 300 ? '...' : ''}
                    </div>
                  )}

                  <div className="flex gap-3">
                    <Link href="/planner" className="flex-1 bg-indigo-500 hover:bg-indigo-600 text-white py-2.5 rounded-lg font-semibold text-sm text-center transition-colors">
                      Start Session
                    </Link>
                    <button onClick={runAgent} className="px-4 py-2.5 border border-zinc-700 text-zinc-400 hover:text-zinc-200 rounded-lg text-sm transition-colors">
                      Refresh
                    </button>
                  </div>
                </div>
              )}

              {!loading && !recommendation && reason && (
                <div className="text-center py-4">
                  <p className="text-zinc-400 text-sm mb-4">{reason}</p>
                  <button onClick={runAgent} className="text-indigo-400 hover:text-indigo-300 text-sm font-medium">Try again</button>
                </div>
              )}
            </div>
          </div>

          {/* Today's schedule */}
          {sessions.length > 0 && (
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
              <div className="px-6 py-4 border-b border-zinc-800/50 flex items-center justify-between">
                <h3 className="font-semibold text-zinc-100 text-sm">Today&apos;s Schedule</h3>
                <Link href="/calendar" className="text-xs text-indigo-400 hover:text-indigo-300">View all</Link>
              </div>
              <div className="divide-y divide-zinc-800/50">
                {sessions.map(session => (
                  <div key={session.id} className="px-6 py-4 flex items-center gap-4">
                    <div className="text-xs text-zinc-500 w-12 shrink-0">
                      {new Date(session.scheduled_start).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                    <div className="w-1 h-8 rounded-full shrink-0" style={{ background: session.courses?.color || '#6366f1' }} />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-zinc-200 truncate">{session.title}</div>
                      <div className="text-xs text-zinc-500">{session.courses?.name}</div>
                    </div>
                    <div className={`text-xs px-2 py-1 rounded-md font-medium ${
                      session.status === 'completed' ? 'bg-emerald-500/10 text-emerald-400' :
                      session.status === 'in_progress' ? 'bg-indigo-500/10 text-indigo-400' :
                      'bg-zinc-800 text-zinc-500'
                    }`}>
                      {session.status}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Courses grid */}
          {courses.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-zinc-100 text-sm">My Courses</h3>
                <Link href="/courses" className="text-xs text-indigo-400 hover:text-indigo-300">Manage</Link>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {courses.slice(0, 4).map(course => (
                  <Link key={course.id} href={`/courses/${course.id}`} className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 hover:border-zinc-700 transition-colors group">
                    <div className="flex items-start justify-between mb-3">
                      <div className="w-2.5 h-2.5 rounded-full mt-1" style={{ background: course.color || '#6366f1' }} />
                      <ChevronRight size={14} className="text-zinc-600 group-hover:text-zinc-400 transition-colors" />
                    </div>
                    <div className="text-sm font-semibold text-zinc-200 leading-snug">{course.name}</div>
                    <div className="text-xs text-zinc-500 mt-0.5">{course.code}</div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {courses.length === 0 && (
            <div className="bg-zinc-900 border border-zinc-800 border-dashed rounded-2xl p-10 text-center">
              <BookOpen size={32} className="text-zinc-700 mx-auto mb-3" />
              <div className="text-zinc-400 font-medium mb-1">No courses yet</div>
              <div className="text-zinc-600 text-sm mb-4">Add your courses to get started</div>
              <Link href="/courses" className="bg-indigo-500 hover:bg-indigo-600 text-white px-5 py-2 rounded-lg text-sm font-medium transition-colors">
                Add Your First Course
              </Link>
            </div>
          )}
        </div>

        {/* Right column */}
        <div className="space-y-6">
          {/* Urgent items */}
          {urgentItems.length > 0 && (
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
              <div className="px-5 py-4 border-b border-zinc-800/50 flex items-center gap-2">
                <AlertCircle size={14} className="text-amber-400" />
                <h3 className="font-semibold text-zinc-100 text-sm">Urgent</h3>
              </div>
              <div className="divide-y divide-zinc-800/50">
                {urgentItems.map((item, i) => (
                  <div key={i} className="px-5 py-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-medium text-zinc-200 leading-snug">{item.title}</div>
                        <div className="text-xs text-zinc-500 mt-0.5">{item.subtitle}</div>
                      </div>
                      <div className={`shrink-0 text-xs font-bold px-2 py-1 rounded-md ${
                        item.daysLeft <= 1 ? 'bg-red-500/10 text-red-400' :
                        item.daysLeft <= 3 ? 'bg-amber-500/10 text-amber-400' :
                        'bg-zinc-800 text-zinc-400'
                      }`}>
                        {item.daysLeft === 0 ? 'TODAY' : item.daysLeft === 1 ? 'TOMORROW' : `${item.daysLeft}d`}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Upcoming deadlines list */}
          {(assignments.length > 0 || exams.length > 0) && (
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
              <div className="px-5 py-4 border-b border-zinc-800/50">
                <h3 className="font-semibold text-zinc-100 text-sm">Upcoming Deadlines</h3>
              </div>
              <div className="divide-y divide-zinc-800/50">
                {[
                  ...assignments.slice(0, 3).map(a => ({
                    title: a.title,
                    course: a.courses?.name || '',
                    date: a.due_date,
                    type: 'assignment',
                    color: a.courses?.color || '#6366f1',
                  })),
                  ...exams.slice(0, 2).map(e => ({
                    title: e.title,
                    course: e.courses?.name || '',
                    date: e.exam_date,
                    type: 'exam',
                    color: e.courses?.color || '#6366f1',
                  })),
                ].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()).slice(0, 5).map((item, i) => {
                  const days = daysUntil(item.date)
                  return (
                    <div key={i} className="px-5 py-3 flex items-center gap-3">
                      <div className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: item.color }} />
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-medium text-zinc-300 truncate">{item.title}</div>
                        <div className="text-xs text-zinc-600">{item.course}</div>
                      </div>
                      <div className={`text-xs font-medium shrink-0 ${days <= 2 ? 'text-red-400' : days <= 5 ? 'text-amber-400' : 'text-zinc-500'}`}>
                        {formatDate(item.date)}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* Quick stats */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5">
            <h3 className="font-semibold text-zinc-100 text-sm mb-4">This Semester</h3>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-xs text-zinc-500">Courses</span>
                <span className="text-sm font-semibold text-zinc-200">{courses.length}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-xs text-zinc-500">Assignments</span>
                <span className="text-sm font-semibold text-zinc-200">{assignments.length} pending</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-xs text-zinc-500">Exams</span>
                <span className="text-sm font-semibold text-zinc-200">{exams.length} upcoming</span>
              </div>
            </div>
          </div>

          {/* Quick actions */}
          <div className="space-y-2">
            <Link href="/ai" className="flex items-center gap-3 bg-zinc-900 border border-zinc-800 hover:border-zinc-700 rounded-xl px-4 py-3.5 transition-colors group">
              <div className="w-7 h-7 bg-indigo-500/10 rounded-lg flex items-center justify-center">
                <TrendingUp size={14} className="text-indigo-400" />
              </div>
              <div>
                <div className="text-sm font-medium text-zinc-200">AI Tutor</div>
                <div className="text-xs text-zinc-600">Ask anything</div>
              </div>
              <ChevronRight size={14} className="text-zinc-600 ml-auto group-hover:text-zinc-400" />
            </Link>
            <Link href="/planner" className="flex items-center gap-3 bg-zinc-900 border border-zinc-800 hover:border-zinc-700 rounded-xl px-4 py-3.5 transition-colors group">
              <div className="w-7 h-7 bg-emerald-500/10 rounded-lg flex items-center justify-center">
                <Zap size={14} className="text-emerald-400" />
              </div>
              <div>
                <div className="text-sm font-medium text-zinc-200">Study Planner</div>
                <div className="text-xs text-zinc-600">Plan your sessions</div>
              </div>
              <ChevronRight size={14} className="text-zinc-600 ml-auto group-hover:text-zinc-400" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
