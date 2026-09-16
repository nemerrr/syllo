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
    title: string; course: string; type: string; priorityScore: number; daysLeft: number; estimatedMinutes: number; label: string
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

  const upcomingDeadlines = [
    ...assignments.slice(0, 3).map(a => ({ title: a.title, course: a.courses?.name || '', date: a.due_date, type: 'assignment', color: a.courses?.color || '#6366f1' })),
    ...exams.slice(0, 2).map(e => ({ title: e.title, course: e.courses?.name || '', date: e.exam_date, type: 'exam', color: e.courses?.color || '#6366f1' })),
  ].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()).slice(0, 5)

  async function runAgent() {
    setLoading(true)
    setRecommendation(null)
    setReason('')
    const steps = ['Checking deadlines', 'Checking exams', 'Analyzing progress', 'Building recommendation']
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

  // Getting started checklist
  const hasCourse = courses.length > 0
  const hasDeadlines = assignments.length > 0 || exams.length > 0
  const showChecklist = !hideChecklist && !(hasCourse && hasDeadlines)
  const checklistSteps = [
    { done: hasCourse, label: 'Add your courses', href: '/courses', cta: 'Add course' },
    { done: hasDeadlines, label: 'Add assignments & exams', href: courses[0] ? `/courses/${courses[0].id}` : '/courses', cta: 'Open course' },
    { done: false, label: 'Upload course materials', href: courses[0] ? `/courses/${courses[0].id}` : '/courses', cta: 'Upload' },
    { done: false, label: 'Try the AI Tutor', href: '/ai', cta: 'Try now' },
  ]
  const completedCount = checklistSteps.filter(s => s.done).length

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl">

      {/* ── HEADER ── */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-zinc-100 tracking-tight">{getGreeting()}, {name}.</h1>
        <p className="text-zinc-500 text-sm mt-0.5">
          {courses.length === 0 ? "Let's get you set up." : `${courses.length} course${courses.length !== 1 ? 's' : ''} this semester`}
        </p>
      </div>

      {/* ── STAT STRIP (mobile) ── */}
      <div className="grid grid-cols-3 gap-2 mb-5 lg:hidden">
        {[
          { label: 'Courses', value: courses.length, color: 'text-indigo-400' },
          { label: 'Assignments', value: assignments.length, color: 'text-amber-400' },
          { label: 'Exams', value: exams.length, color: 'text-red-400' },
        ].map(stat => (
          <div key={stat.label} className="bg-zinc-900 border border-zinc-800 rounded-2xl p-3 text-center">
            <div className={`text-2xl font-black ${stat.color}`}>{stat.value}</div>
            <div className="text-[10px] text-zinc-500 mt-0.5 font-medium">{stat.label}</div>
          </div>
        ))}
      </div>

      {/* ── URGENT ITEMS ── */}
      {urgentItems.length > 0 && (
        <div className="mb-5 bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
          <div className="px-4 py-3 border-b border-zinc-800/50 flex items-center gap-2">
            <AlertCircle size={14} className="text-amber-400" />
            <span className="text-sm font-semibold text-zinc-100">Urgent</span>
          </div>
          <div className="divide-y divide-zinc-800/50">
            {urgentItems.map((item, i) => (
              <div key={i} className="flex items-center gap-3 px-4 py-3">
                <div className="w-1 h-8 rounded-full shrink-0" style={{ background: item.color }} />
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-zinc-200 truncate">{item.title}</div>
                  <div className="text-xs text-zinc-500">{item.subtitle}</div>
                </div>
                <div className={`shrink-0 text-xs font-bold px-2.5 py-1 rounded-lg ${
                  item.daysLeft <= 1 ? 'bg-red-500/10 text-red-400' :
                  item.daysLeft <= 3 ? 'bg-amber-500/10 text-amber-400' :
                  'bg-zinc-800 text-zinc-400'
                }`}>
                  {item.daysLeft === 0 ? 'TODAY' : item.daysLeft === 1 ? 'TOMORROW' : `${item.daysLeft}d`}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── GETTING STARTED CHECKLIST ── */}
      {showChecklist && (
        <div className="mb-5 bg-zinc-900 border border-indigo-500/20 rounded-2xl overflow-hidden">
          <div className="px-4 py-3 border-b border-zinc-800/50 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex gap-1">
                {checklistSteps.map((s, i) => (
                  <div key={i} className={`h-1.5 w-7 rounded-full ${s.done ? 'bg-indigo-500' : 'bg-zinc-700'}`} />
                ))}
              </div>
              <span className="text-xs font-semibold text-zinc-300">{completedCount}/{checklistSteps.length} done</span>
            </div>
            <button onClick={() => setHideChecklist(true)} className="text-zinc-600 hover:text-zinc-400 p-1">
              <X size={14} />
            </button>
          </div>
          <div className="divide-y divide-zinc-800/40">
            {checklistSteps.map((step, i) => (
              <div key={i} className={`flex items-center gap-3 px-4 py-3.5 ${step.done ? 'opacity-50' : ''}`}>
                {step.done
                  ? <CheckCircle2 size={18} className="text-indigo-400 shrink-0" />
                  : <Circle size={18} className="text-zinc-600 shrink-0" />
                }
                <span className={`flex-1 text-sm font-medium ${step.done ? 'line-through text-zinc-500' : 'text-zinc-200'}`}>
                  {step.label}
                </span>
                {!step.done && (
                  <Link href={step.href} className="shrink-0 text-xs font-semibold text-indigo-400 bg-indigo-500/10 hover:bg-indigo-500/20 px-3 py-1.5 rounded-xl transition-colors">
                    {step.cta}
                  </Link>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* ── LEFT / MAIN COLUMN ── */}
        <div className="lg:col-span-2 space-y-5">

          {/* AI Priority Engine */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
            <div className="px-5 pt-5 pb-4 border-b border-zinc-800/50">
              <div className="flex items-center gap-2 mb-1">
                <Zap size={14} className="text-indigo-400" />
                <span className="text-xs font-bold text-indigo-400 uppercase tracking-wider">AI Priority Engine</span>
              </div>
              <h2 className="text-base font-bold text-zinc-100">What should I do now?</h2>
            </div>
            <div className="p-5">
              {!loading && !recommendation && !reason && (
                <div className="text-center py-4">
                  <p className="text-zinc-500 text-sm mb-5">Syllo analyzes your deadlines and tells you exactly what needs attention.</p>
                  <button
                    onClick={runAgent}
                    className="w-full sm:w-auto bg-indigo-500 hover:bg-indigo-400 text-white px-6 py-3 rounded-xl font-semibold text-sm transition-all active:scale-[0.97]"
                  >
                    Analyze My Academic State
                  </button>
                </div>
              )}
              {loading && (
                <div className="py-2 space-y-2.5">
                  {checkSteps.map((step, i) => (
                    <div key={i} className="flex items-center gap-2.5 text-sm">
                      <div className="w-4 h-4 rounded-full bg-indigo-500/20 border border-indigo-500/40 flex items-center justify-center shrink-0">
                        <div className="w-1.5 h-1.5 rounded-full bg-indigo-400" />
                      </div>
                      <span className="text-zinc-400">{step}</span>
                    </div>
                  ))}
                  {checkSteps.length < 4 && (
                    <div className="flex items-center gap-2.5">
                      <Loader2 size={16} className="text-indigo-400 animate-spin shrink-0" />
                      <span className="text-zinc-500 text-sm">Processing...</span>
                    </div>
                  )}
                </div>
              )}
              {!loading && recommendation && (
                <div>
                  <div className="bg-indigo-500/5 border border-indigo-500/20 rounded-xl p-4 mb-4">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex-1 min-w-0 mr-3">
                        <div className="text-xs font-bold text-indigo-400 uppercase tracking-wider mb-1">
                          {recommendation.type === 'exam' ? 'Exam Prep' : 'Assignment'}
                        </div>
                        <div className="text-base font-bold text-zinc-100 leading-snug">{recommendation.title}</div>
                        <div className="text-xs text-zinc-400 mt-0.5">{recommendation.course}</div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-2xl font-black text-indigo-400">{recommendation.priorityScore}</div>
                        <div className="text-[10px] text-zinc-500">priority</div>
                      </div>
                    </div>
                    <div className="flex gap-3 text-xs text-zinc-400">
                      <span className="flex items-center gap-1"><Clock size={11} /> {formatMinutes(recommendation.estimatedMinutes)}</span>
                      <span className="flex items-center gap-1"><Calendar size={11} /> {recommendation.daysLeft}d left</span>
                    </div>
                  </div>
                  {reason && <p className="text-sm text-zinc-400 leading-relaxed mb-4 border-l-2 border-zinc-700 pl-3">{reason.slice(0, 250)}{reason.length > 250 ? '…' : ''}</p>}
                  <div className="flex gap-2">
                    <Link href="/planner" className="flex-1 bg-indigo-500 hover:bg-indigo-400 text-white py-3 rounded-xl font-semibold text-sm text-center transition-colors">Start Session</Link>
                    <button onClick={runAgent} className="px-4 py-3 border border-zinc-700 text-zinc-400 hover:text-zinc-200 rounded-xl text-sm transition-colors">Refresh</button>
                  </div>
                </div>
              )}
              {!loading && !recommendation && reason && (
                <div className="text-center py-4">
                  <p className="text-zinc-400 text-sm mb-3">{reason}</p>
                  <button onClick={runAgent} className="text-indigo-400 text-sm font-medium">Try again</button>
                </div>
              )}
            </div>
          </div>

          {/* Quick actions — mobile only */}
          <div className="grid grid-cols-2 gap-2 lg:hidden">
            <Link href="/tools" className="flex items-center gap-3 bg-zinc-900 border border-zinc-800 rounded-2xl px-4 py-3.5 active:scale-[0.97] transition-all duration-150">
              <div className="w-8 h-8 bg-indigo-500/10 rounded-xl flex items-center justify-center shrink-0">
                <Zap size={15} className="text-indigo-400" />
              </div>
              <div>
                <div className="text-sm font-semibold text-zinc-200">Study Tools</div>
                <div className="text-xs text-zinc-600">Quiz & revision</div>
              </div>
            </Link>
            <Link href="/ai" className="flex items-center gap-3 bg-zinc-900 border border-zinc-800 rounded-2xl px-4 py-3.5 active:scale-[0.97] transition-all duration-150">
              <div className="w-8 h-8 bg-violet-500/10 rounded-xl flex items-center justify-center shrink-0">
                <TrendingUp size={15} className="text-violet-400" />
              </div>
              <div>
                <div className="text-sm font-semibold text-zinc-200">AI Tutor</div>
                <div className="text-xs text-zinc-600">Ask anything</div>
              </div>
            </Link>
          </div>

          {/* Today's sessions */}
          {sessions.length > 0 && (
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
              <div className="px-4 py-3 border-b border-zinc-800/50 flex items-center justify-between">
                <h3 className="font-semibold text-zinc-100 text-sm">Today&apos;s Sessions</h3>
                <Link href="/calendar" className="text-xs text-indigo-400">View all</Link>
              </div>
              <div className="divide-y divide-zinc-800/40">
                {sessions.map(session => (
                  <div key={session.id} className="px-4 py-3 flex items-center gap-3">
                    <div className="w-1 h-8 rounded-full shrink-0" style={{ background: session.courses?.color || '#6366f1' }} />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-zinc-200 truncate">{session.title}</div>
                      <div className="text-xs text-zinc-500">{session.courses?.name} · {new Date(session.scheduled_start).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                    </div>
                    <div className={`text-xs px-2 py-0.5 rounded-full font-medium shrink-0 ${
                      session.status === 'completed' ? 'bg-emerald-500/10 text-emerald-400' :
                      session.status === 'in_progress' ? 'bg-indigo-500/10 text-indigo-400' :
                      'bg-zinc-800 text-zinc-500'
                    }`}>{session.status}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* My Courses */}
          {courses.length > 0 ? (
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold text-zinc-100 text-sm">My Courses</h3>
                <Link href="/courses" className="text-xs text-indigo-400">Manage</Link>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {courses.slice(0, 4).map(course => (
                  <Link key={course.id} href={`/courses/${course.id}`} className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 hover:border-zinc-700 active:scale-[0.97] transition-all duration-150 group">
                    <div className="flex items-start justify-between mb-3">
                      <div className="w-2.5 h-2.5 rounded-full mt-0.5" style={{ background: course.color || '#6366f1' }} />
                      <ChevronRight size={13} className="text-zinc-600 group-hover:text-zinc-400" />
                    </div>
                    <div className="text-sm font-semibold text-zinc-200 leading-snug">{course.name}</div>
                    <div className="text-xs text-zinc-500 mt-0.5">{course.code}</div>
                  </Link>
                ))}
              </div>
            </div>
          ) : (
            <div className="bg-zinc-900 border border-zinc-800 border-dashed rounded-2xl p-8 text-center">
              <BookOpen size={28} className="text-zinc-700 mx-auto mb-3" />
              <div className="text-zinc-300 font-semibold mb-1">No courses yet</div>
              <div className="text-zinc-500 text-sm mb-4">Add your courses to get started</div>
              <Link href="/courses" className="bg-indigo-500 hover:bg-indigo-400 text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition-colors inline-block">
                Add Your First Course
              </Link>
            </div>
          )}
        </div>

        {/* ── RIGHT COLUMN (desktop only) ── */}
        <div className="hidden lg:block space-y-5">
          {/* Stats */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5">
            <h3 className="font-semibold text-zinc-100 text-sm mb-4">This Semester</h3>
            <div className="space-y-3">
              {[
                { label: 'Courses', value: courses.length },
                { label: 'Assignments', value: `${assignments.length} pending` },
                { label: 'Exams', value: `${exams.length} upcoming` },
              ].map(s => (
                <div key={s.label} className="flex justify-between items-center">
                  <span className="text-xs text-zinc-500">{s.label}</span>
                  <span className="text-sm font-semibold text-zinc-200">{s.value}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Upcoming deadlines */}
          {upcomingDeadlines.length > 0 && (
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
              <div className="px-5 py-4 border-b border-zinc-800/50">
                <h3 className="font-semibold text-zinc-100 text-sm">Upcoming Deadlines</h3>
              </div>
              <div className="divide-y divide-zinc-800/40">
                {upcomingDeadlines.map((item, i) => {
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

          {/* Quick actions */}
          <div className="space-y-2">
            {[
              { href: '/ai', label: 'AI Tutor', sub: 'Ask anything', icon: TrendingUp, color: 'bg-indigo-500/10 text-indigo-400' },
              { href: '/planner', label: 'Study Planner', sub: 'Plan your sessions', icon: Zap, color: 'bg-emerald-500/10 text-emerald-400' },
            ].map(a => (
              <Link key={a.href} href={a.href} className="flex items-center gap-3 bg-zinc-900 border border-zinc-800 hover:border-zinc-700 rounded-xl px-4 py-3.5 transition-colors group">
                <div className={`w-7 h-7 ${a.color} rounded-lg flex items-center justify-center`}>
                  <a.icon size={14} />
                </div>
                <div>
                  <div className="text-sm font-medium text-zinc-200">{a.label}</div>
                  <div className="text-xs text-zinc-600">{a.sub}</div>
                </div>
                <ChevronRight size={14} className="text-zinc-600 ml-auto group-hover:text-zinc-400" />
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* ── UPCOMING DEADLINES (mobile only) ── */}
      {upcomingDeadlines.length > 0 && (
        <div className="mt-5 lg:hidden bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
          <div className="px-4 py-3 border-b border-zinc-800/50">
            <h3 className="font-semibold text-zinc-100 text-sm">Upcoming Deadlines</h3>
          </div>
          <div className="divide-y divide-zinc-800/40">
            {upcomingDeadlines.map((item, i) => {
              const days = daysUntil(item.date)
              return (
                <div key={i} className="px-4 py-3 flex items-center gap-3">
                  <div className="w-1 h-8 rounded-full shrink-0" style={{ background: item.color }} />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-zinc-200 truncate">{item.title}</div>
                    <div className="text-xs text-zinc-500">{item.course}</div>
                  </div>
                  <div className={`text-xs font-semibold shrink-0 px-2 py-1 rounded-lg ${
                    days <= 2 ? 'bg-red-500/10 text-red-400' :
                    days <= 5 ? 'bg-amber-500/10 text-amber-400' :
                    'bg-zinc-800 text-zinc-400'
                  }`}>
                    {days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : formatDate(item.date)}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
