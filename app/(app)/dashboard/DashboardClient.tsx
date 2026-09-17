'use client'

import { useState } from 'react'
import { formatDate, daysUntil, formatMinutes } from '@/lib/utils'
import {
  BookOpen, Clock, AlertTriangle, Zap,
  Calendar, ChevronRight, Loader2, CheckCircle2, Circle,
  X, Brain, Sparkles, ArrowRight, Target
} from 'lucide-react'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'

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
  if (h < 5) return 'Up late'
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

const card = 'rounded-2xl overflow-hidden'
const cardStyle = { background: '#0d0d1a', border: '1px solid rgba(255,255,255,0.06)' }
const cardHeader = 'px-5 py-4 flex items-center justify-between'
const cardHeaderBorder = { borderBottom: '1px solid rgba(255,255,255,0.05)' }

export default function DashboardClient({ user, profile, courses, assignments, exams, sessions }: Props) {
  const [hideChecklist, setHideChecklist] = useState(false)
  const [loading, setLoading] = useState(false)
  const [recommendation, setRecommendation] = useState<{
    title: string; course: string; type: string; priorityScore: number; daysLeft: number; estimatedMinutes: number; label: string
  } | null>(null)
  const [reason, setReason] = useState('')
  const [checkSteps, setCheckSteps] = useState<string[]>([])

  const firstName = profile?.full_name?.split(' ')[0] || user?.email?.split('@')[0] || 'Student'

  const urgentItems = [
    ...exams.filter(e => daysUntil(e.exam_date) <= 7).map(e => ({
      type: 'exam', title: (e.courses?.name || 'Exam'), subtitle: e.title, daysLeft: daysUntil(e.exam_date), color: e.courses?.color || '#6366f1',
    })),
    ...assignments.filter(a => daysUntil(a.due_date) <= 3 && a.status !== 'submitted').map(a => ({
      type: 'assignment', title: a.title, subtitle: a.courses?.name || '', daysLeft: daysUntil(a.due_date), color: a.courses?.color || '#6366f1',
    })),
  ].sort((a, b) => a.daysLeft - b.daysLeft).slice(0, 5)

  const upcomingDeadlines = [
    ...assignments.filter(a => a.status !== 'submitted').slice(0, 4).map(a => ({
      title: a.title, course: a.courses?.name || '', date: a.due_date, type: 'assignment', color: a.courses?.color || '#6366f1',
    })),
    ...exams.slice(0, 3).map(e => ({
      title: e.title, course: e.courses?.name || '', date: e.exam_date, type: 'exam', color: e.courses?.color || '#6366f1',
    })),
  ].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()).slice(0, 6)

  async function runAgent() {
    setLoading(true)
    setRecommendation(null)
    setReason('')
    const steps = ['Scanning deadlines', 'Checking exam schedule', 'Analysing quiz performance', 'Ranking priorities']
    setCheckSteps([])
    for (let i = 0; i < steps.length; i++) {
      await new Promise(r => setTimeout(r, 350))
      setCheckSteps(prev => [...prev, steps[i]])
    }
    try {
      const res = await fetch('/api/ai/agent', { method: 'POST' })
      const data = await res.json()
      setRecommendation(data.recommendation)
      setReason(data.reason || data.message || '')
    } catch {
      setReason('Could not reach AI — please try again.')
    }
    setLoading(false)
  }

  const hasCourse = courses.length > 0
  const hasDeadlines = assignments.length > 0 || exams.length > 0
  const showChecklist = !hideChecklist && !(hasCourse && hasDeadlines)

  const checklistSteps = [
    { done: hasCourse, label: 'Add your first course', href: '/courses', cta: 'Add course' },
    { done: hasDeadlines, label: 'Add assignments & exams', href: courses[0] ? `/courses/${courses[0].id}` : '/courses', cta: 'Open course' },
    { done: false, label: 'Upload course materials', href: courses[0] ? `/courses/${courses[0].id}` : '/courses', cta: 'Upload PDF' },
    { done: false, label: 'Chat with AI Tutor', href: '/ai', cta: 'Try now' },
  ]
  const completedCount = checklistSteps.filter(s => s.done).length

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl">

      {/* ── HEADER ── */}
      <div className="mb-7">
        <p className="text-sm font-medium mb-1" style={{ color: 'rgba(255,255,255,0.3)' }}>{getGreeting()}</p>
        <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
          {firstName}<span style={{ color: 'rgba(255,255,255,0.2)' }}>.</span>
        </h1>
        <p className="text-sm mt-1" style={{ color: 'rgba(255,255,255,0.3)' }}>
          {courses.length === 0 ? "Let's get you set up →" : `${courses.length} course${courses.length !== 1 ? 's' : ''} · ${assignments.filter(a => a.status !== 'submitted').length} pending`}
        </p>
      </div>

      {/* ── QUICK STATS (mobile) ── */}
      <div className="grid grid-cols-3 gap-2 mb-5 lg:hidden">
        {[
          { label: 'Courses', value: courses.length, color: '#818cf8' },
          { label: 'Due soon', value: assignments.filter(a => daysUntil(a.due_date) <= 7 && a.status !== 'submitted').length, color: '#fbbf24' },
          { label: 'Exams', value: exams.length, color: '#f87171' },
        ].map(s => (
          <div key={s.label} className={card} style={{ ...cardStyle, textAlign: 'center', padding: '14px 8px' }}>
            <div className="text-2xl font-black leading-none mb-1" style={{ color: s.color }}>{s.value}</div>
            <div className="text-[10px] font-semibold" style={{ color: 'rgba(255,255,255,0.3)' }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* ── URGENT BANNER ── */}
      <AnimatePresence>
        {urgentItems.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className={`${card} mb-5`}
            style={{ background: 'rgba(251,191,36,0.05)', border: '1px solid rgba(251,191,36,0.15)' }}
          >
            <div className={cardHeader} style={{ borderBottom: '1px solid rgba(251,191,36,0.1)' }}>
              <div className="flex items-center gap-2">
                <AlertTriangle size={13} className="text-amber-400" />
                <span className="text-xs font-bold text-amber-400 uppercase tracking-wider">Needs attention</span>
              </div>
            </div>
            <div className="divide-y" style={{ borderColor: 'rgba(255,255,255,0.04)' }}>
              {urgentItems.map((item, i) => (
                <div key={i} className="flex items-center gap-3 px-5 py-3">
                  <div className="w-1 h-8 rounded-full shrink-0" style={{ background: item.color }} />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold text-white truncate">{item.title}</div>
                    <div className="text-xs" style={{ color: 'rgba(255,255,255,0.35)' }}>{item.subtitle}</div>
                  </div>
                  <div className="shrink-0 text-xs font-bold px-2.5 py-1 rounded-lg"
                    style={item.daysLeft === 0 ? { background: 'rgba(239,68,68,0.12)', color: '#f87171' }
                      : item.daysLeft <= 2 ? { background: 'rgba(251,191,36,0.12)', color: '#fbbf24' }
                      : { background: 'rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.4)' }}>
                    {item.daysLeft === 0 ? 'TODAY' : item.daysLeft === 1 ? 'TMR' : `${item.daysLeft}d`}
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── GETTING STARTED ── */}
      <AnimatePresence>
        {showChecklist && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, height: 0 }}
            className={`${card} mb-5`}
            style={{ background: 'rgba(99,102,241,0.05)', border: '1px solid rgba(99,102,241,0.15)' }}
          >
            <div className={cardHeader} style={{ borderBottom: "1px solid rgba(99,102,241,0.1)" }}>
              <div className="flex items-center gap-3">
                <div className="flex gap-1">
                  {checklistSteps.map((s, i) => (
                    <div key={i} className="h-1 w-6 rounded-full transition-colors duration-300"
                      style={{ background: s.done ? '#6366f1' : 'rgba(255,255,255,0.1)' }} />
                  ))}
                </div>
                <span className="text-xs font-semibold" style={{ color: 'rgba(255,255,255,0.5)' }}>
                  {completedCount}/{checklistSteps.length} done
                </span>
              </div>
              <button onClick={() => setHideChecklist(true)} style={{ color: 'rgba(255,255,255,0.3)' }} className="hover:text-white transition-colors">
                <X size={14} />
              </button>
            </div>
            <div>
              {checklistSteps.map((step, i) => (
                <div key={i} className="flex items-center gap-3 px-5 py-3.5"
                  style={{ borderBottom: i < checklistSteps.length - 1 ? '1px solid rgba(255,255,255,0.04)' : 'none', opacity: step.done ? 0.45 : 1 }}>
                  {step.done
                    ? <CheckCircle2 size={16} className="text-indigo-400 shrink-0" />
                    : <Circle size={16} className="shrink-0" style={{ color: 'rgba(255,255,255,0.2)' }} />}
                  <span className="flex-1 text-sm font-medium" style={{ color: step.done ? 'rgba(255,255,255,0.4)' : 'rgba(255,255,255,0.85)', textDecoration: step.done ? 'line-through' : 'none' }}>
                    {step.label}
                  </span>
                  {!step.done && (
                    <Link href={step.href}
                      className="shrink-0 text-xs font-bold px-3 py-1.5 rounded-lg transition-colors"
                      style={{ background: 'rgba(99,102,241,0.15)', color: '#818cf8' }}>
                      {step.cta} →
                    </Link>
                  )}
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

        {/* ── MAIN COLUMN ── */}
        <div className="lg:col-span-2 space-y-5">

          {/* AI Priority Engine */}
          <div className={card} style={cardStyle}>
            <div className={cardHeader} style={cardHeaderBorder}>
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-lg flex items-center justify-center" style={{ background: 'rgba(99,102,241,0.15)' }}>
                  <Zap size={12} className="text-indigo-400" />
                </div>
                <div>
                  <div className="text-xs font-bold text-indigo-400 uppercase tracking-wider">AI Priority Engine</div>
                </div>
              </div>
              {(recommendation || reason) && !loading && (
                <button onClick={runAgent} className="text-xs font-semibold transition-colors"
                  style={{ color: 'rgba(255,255,255,0.3)' }}>Refresh</button>
              )}
            </div>

            <div className="p-5">
              {!loading && !recommendation && !reason && (
                <div className="text-center py-6">
                  <div className="w-12 h-12 rounded-2xl flex items-center justify-center mx-auto mb-4"
                    style={{ background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.2)' }}>
                    <Brain size={22} className="text-indigo-400" />
                  </div>
                  <p className="text-sm mb-5 leading-relaxed max-w-xs mx-auto" style={{ color: 'rgba(255,255,255,0.4)' }}>
                    Syllo analyses your deadlines, exam schedule, and quiz performance to tell you exactly what to do next.
                  </p>
                  <button onClick={runAgent}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-bold text-sm text-white transition-all active:scale-[0.97]"
                    style={{ background: 'linear-gradient(135deg,#6366f1,#4f46e5)', boxShadow: '0 4px 20px rgba(99,102,241,0.3)' }}>
                    <Sparkles size={14} />
                    What should I study?
                  </button>
                </div>
              )}

              {loading && (
                <div className="py-2 space-y-3">
                  {checkSteps.map((step, i) => (
                    <motion.div key={i} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }}
                      className="flex items-center gap-2.5 text-sm">
                      <CheckCircle2 size={14} className="text-indigo-400 shrink-0" />
                      <span style={{ color: 'rgba(255,255,255,0.5)' }}>{step}</span>
                    </motion.div>
                  ))}
                  {checkSteps.length < 4 && (
                    <div className="flex items-center gap-2.5">
                      <Loader2 size={14} className="text-indigo-400 animate-spin shrink-0" />
                      <span className="text-sm" style={{ color: 'rgba(255,255,255,0.3)' }}>Processing…</span>
                    </div>
                  )}
                </div>
              )}

              {!loading && recommendation && (
                <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
                  <div className="rounded-xl p-4 mb-4"
                    style={{ background: 'rgba(99,102,241,0.07)', border: '1px solid rgba(99,102,241,0.2)' }}>
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div className="flex-1 min-w-0">
                        <div className="text-[10px] font-bold text-indigo-400 uppercase tracking-wider mb-1">
                          {recommendation.type === 'exam' ? 'Exam Prep · Most Urgent' : 'Assignment · Priority'}
                        </div>
                        <div className="text-base font-bold text-white leading-snug">{recommendation.title}</div>
                        <div className="text-xs mt-0.5" style={{ color: 'rgba(255,255,255,0.4)' }}>{recommendation.course}</div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-3xl font-black text-indigo-400 leading-none">{recommendation.priorityScore}</div>
                        <div className="text-[10px] mt-0.5" style={{ color: 'rgba(255,255,255,0.25)' }}>priority</div>
                      </div>
                    </div>
                    <div className="flex gap-4 text-xs" style={{ color: 'rgba(255,255,255,0.35)' }}>
                      <span className="flex items-center gap-1"><Clock size={11} /> {formatMinutes(recommendation.estimatedMinutes)}</span>
                      <span className="flex items-center gap-1"><Calendar size={11} /> {recommendation.daysLeft}d left</span>
                    </div>
                  </div>
                  {reason && (
                    <p className="text-sm leading-relaxed mb-4 pl-3"
                      style={{ color: 'rgba(255,255,255,0.4)', borderLeft: '2px solid rgba(99,102,241,0.3)' }}>
                      {reason.slice(0, 280)}{reason.length > 280 ? '…' : ''}
                    </p>
                  )}
                  <Link href="/planner"
                    className="flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-sm text-white transition-all"
                    style={{ background: 'linear-gradient(135deg,#6366f1,#4f46e5)', boxShadow: '0 4px 16px rgba(99,102,241,0.25)' }}>
                    Start Study Session <ArrowRight size={14} />
                  </Link>
                </motion.div>
              )}

              {!loading && !recommendation && reason && (
                <div className="text-center py-4">
                  <p className="text-sm mb-3" style={{ color: 'rgba(255,255,255,0.4)' }}>{reason}</p>
                  <button onClick={runAgent} className="text-sm font-semibold text-indigo-400">Try again</button>
                </div>
              )}
            </div>
          </div>

          {/* Quick actions — mobile */}
          <div className="grid grid-cols-2 gap-2.5 lg:hidden">
            {[
              { href: '/tools', label: 'Study Tools', sub: 'Quiz & flashcards', icon: Sparkles, color: '#818cf8', bg: 'rgba(99,102,241,0.1)' },
              { href: '/ai', label: 'AI Tutor', sub: 'Ask anything', icon: Brain, color: '#c084fc', bg: 'rgba(192,132,252,0.1)' },
            ].map(a => (
              <Link key={a.href} href={a.href}
                className="flex items-center gap-3 rounded-2xl px-4 py-3.5 active:scale-[0.96] transition-all"
                style={cardStyle}>
                <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style={{ background: a.bg }}>
                  <a.icon size={16} style={{ color: a.color }} />
                </div>
                <div>
                  <div className="text-sm font-semibold text-white">{a.label}</div>
                  <div className="text-xs" style={{ color: 'rgba(255,255,255,0.3)' }}>{a.sub}</div>
                </div>
              </Link>
            ))}
          </div>

          {/* Today's sessions */}
          {sessions.length > 0 && (
            <div className={card} style={cardStyle}>
              <div className={cardHeader} style={cardHeaderBorder}>
                <span className="text-sm font-bold text-white">Today&apos;s Sessions</span>
                <Link href="/calendar" className="text-xs font-semibold text-indigo-400">View all</Link>
              </div>
              <div>
                {sessions.map((session, i) => (
                  <div key={session.id} className="flex items-center gap-3 px-5 py-3.5"
                    style={{ borderBottom: i < sessions.length - 1 ? '1px solid rgba(255,255,255,0.04)' : 'none' }}>
                    <div className="w-1 h-9 rounded-full shrink-0" style={{ background: session.courses?.color || '#6366f1' }} />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-white truncate">{session.title}</div>
                      <div className="text-xs mt-0.5" style={{ color: 'rgba(255,255,255,0.35)' }}>
                        {session.courses?.name} · {new Date(session.scheduled_start).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </div>
                    <div className="text-[10px] font-bold px-2 py-1 rounded-lg shrink-0"
                      style={session.status === 'completed'
                        ? { background: 'rgba(16,185,129,0.1)', color: '#34d399' }
                        : session.status === 'in_progress'
                        ? { background: 'rgba(99,102,241,0.1)', color: '#818cf8' }
                        : { background: 'rgba(255,255,255,0.05)', color: 'rgba(255,255,255,0.3)' }}>
                      {session.status.replace('_', ' ')}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* My Courses */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-bold text-white">My Courses</span>
              <Link href="/courses" className="text-xs font-semibold text-indigo-400">Manage →</Link>
            </div>
            {courses.length > 0 ? (
              <div className="grid grid-cols-2 gap-2.5">
                {courses.slice(0, 4).map(course => (
                  <Link key={course.id} href={`/courses/${course.id}`}
                    className="rounded-2xl p-4 active:scale-[0.96] transition-all group"
                    style={cardStyle}>
                    <div className="flex items-start justify-between mb-4">
                      <div className="w-2.5 h-2.5 rounded-full mt-0.5" style={{ background: course.color || '#6366f1' }} />
                      <ChevronRight size={13} style={{ color: 'rgba(255,255,255,0.2)' }} className="group-hover:text-white/50 transition-colors" />
                    </div>
                    <div className="text-sm font-bold text-white leading-snug">{course.name}</div>
                    {course.code && <div className="text-xs mt-0.5" style={{ color: 'rgba(255,255,255,0.3)' }}>{course.code}</div>}
                  </Link>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl p-10 text-center"
                style={{ background: 'rgba(255,255,255,0.02)', border: '1px dashed rgba(255,255,255,0.08)' }}>
                <BookOpen size={26} style={{ color: 'rgba(255,255,255,0.15)', margin: '0 auto 12px' }} />
                <div className="text-sm font-semibold text-white mb-1">No courses yet</div>
                <div className="text-xs mb-4" style={{ color: 'rgba(255,255,255,0.3)' }}>Add your semester courses to get started</div>
                <Link href="/courses"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold text-white transition-all"
                  style={{ background: '#6366f1', boxShadow: '0 4px 16px rgba(99,102,241,0.3)' }}>
                  Add First Course
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* ── RIGHT COLUMN (desktop) ── */}
        <div className="hidden lg:flex flex-col gap-5">

          {/* Semester stats */}
          <div className={card} style={cardStyle}>
            <div className={cardHeader} style={cardHeaderBorder}>
              <span className="text-sm font-bold text-white">This Semester</span>
            </div>
            <div className="p-5 space-y-4">
              {[
                { label: 'Active courses', value: courses.length, icon: BookOpen, color: '#818cf8' },
                { label: 'Pending work', value: assignments.filter(a => a.status !== 'submitted').length, icon: Target, color: '#fbbf24' },
                { label: 'Exams ahead', value: exams.length, icon: Calendar, color: '#f87171' },
              ].map(s => (
                <div key={s.label} className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
                    style={{ background: `${s.color}18` }}>
                    <s.icon size={14} style={{ color: s.color }} />
                  </div>
                  <div className="flex-1">
                    <div className="text-xs" style={{ color: 'rgba(255,255,255,0.35)' }}>{s.label}</div>
                  </div>
                  <div className="text-lg font-black text-white">{s.value}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Upcoming deadlines */}
          {upcomingDeadlines.length > 0 ? (
            <div className={card} style={cardStyle}>
              <div className={cardHeader} style={cardHeaderBorder}>
                <span className="text-sm font-bold text-white">Deadlines</span>
                <Link href="/schedule" className="text-xs font-semibold text-indigo-400">See all</Link>
              </div>
              <div>
                {upcomingDeadlines.map((item, i) => {
                  const days = daysUntil(item.date)
                  return (
                    <div key={i} className="flex items-center gap-3 px-5 py-3"
                      style={{ borderBottom: i < upcomingDeadlines.length - 1 ? '1px solid rgba(255,255,255,0.04)' : 'none' }}>
                      <div className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: item.color }} />
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-semibold text-white truncate">{item.title}</div>
                        <div className="text-[10px]" style={{ color: 'rgba(255,255,255,0.3)' }}>{item.course}</div>
                      </div>
                      <div className="text-[11px] font-bold shrink-0"
                        style={{ color: days <= 2 ? '#f87171' : days <= 5 ? '#fbbf24' : 'rgba(255,255,255,0.35)' }}>
                        {days === 0 ? 'Today' : days === 1 ? 'Tmr' : formatDate(item.date)}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          ) : (
            <div className="rounded-2xl p-5 text-center" style={{ background: 'rgba(255,255,255,0.02)', border: '1px dashed rgba(255,255,255,0.06)' }}>
              <p className="text-xs" style={{ color: 'rgba(255,255,255,0.2)' }}>No upcoming deadlines</p>
            </div>
          )}

          {/* Quick links */}
          <div className="space-y-2">
            {[
              { href: '/ai', label: 'AI Tutor', sub: 'Ask anything', icon: Brain, color: '#c084fc', bg: 'rgba(192,132,252,0.1)' },
              { href: '/planner', label: 'Study Planner', sub: 'Schedule sessions', icon: Zap, color: '#34d399', bg: 'rgba(52,211,153,0.1)' },
              { href: '/tools', label: 'Quiz Generator', sub: 'Test yourself', icon: Sparkles, color: '#818cf8', bg: 'rgba(99,102,241,0.1)' },
            ].map(a => (
              <Link key={a.href} href={a.href}
                className="flex items-center gap-3 rounded-xl px-4 py-3 transition-all group"
                style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)' }}>
                <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0" style={{ background: a.bg }}>
                  <a.icon size={14} style={{ color: a.color }} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold text-white">{a.label}</div>
                  <div className="text-xs" style={{ color: 'rgba(255,255,255,0.3)' }}>{a.sub}</div>
                </div>
                <ChevronRight size={13} style={{ color: 'rgba(255,255,255,0.2)' }} className="group-hover:text-white/50 transition-colors" />
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* ── DEADLINES (mobile) ── */}
      {upcomingDeadlines.length > 0 && (
        <div className={`${card} mt-5 lg:hidden`} style={cardStyle}>
          <div className={cardHeader} style={cardHeaderBorder}>
            <span className="text-sm font-bold text-white">Deadlines</span>
            <Link href="/schedule" className="text-xs font-semibold text-indigo-400">See all</Link>
          </div>
          <div>
            {upcomingDeadlines.slice(0, 4).map((item, i) => {
              const days = daysUntil(item.date)
              return (
                <div key={i} className="flex items-center gap-3 px-5 py-3.5"
                  style={{ borderBottom: i < Math.min(upcomingDeadlines.length, 4) - 1 ? '1px solid rgba(255,255,255,0.04)' : 'none' }}>
                  <div className="w-1 h-9 rounded-full shrink-0" style={{ background: item.color }} />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold text-white truncate">{item.title}</div>
                    <div className="text-xs" style={{ color: 'rgba(255,255,255,0.35)' }}>{item.course}</div>
                  </div>
                  <div className="shrink-0 text-xs font-bold px-2.5 py-1 rounded-lg"
                    style={days === 0 ? { background: 'rgba(239,68,68,0.12)', color: '#f87171' }
                      : days <= 2 ? { background: 'rgba(251,191,36,0.12)', color: '#fbbf24' }
                      : { background: 'rgba(255,255,255,0.05)', color: 'rgba(255,255,255,0.4)' }}>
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
