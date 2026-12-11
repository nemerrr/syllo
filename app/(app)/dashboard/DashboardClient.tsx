'use client'

import { useState } from 'react'
import { formatDate, daysUntil, formatMinutes, parseLocalDate } from '@/lib/utils'
import {
  BookOpen, Clock, AlertTriangle,
  Calendar, ChevronRight, Loader2, CheckCircle2, Circle,
  X, Brain, Sparkles, ArrowRight, Target, Zap, Flame, TrendingUp
} from 'lucide-react'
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
  if (h < 5) return 'Up late'
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

const card = 'rounded-2xl overflow-hidden'
const cardStyle = { background: 'var(--bg-card)', border: '1px solid var(--border)' }
const cardHeader = 'px-5 py-4 flex items-center justify-between'
const cardHeaderBorder = { borderBottom: '1px solid var(--border-sub)' }

export default function DashboardClient({ user, profile, courses, assignments, exams, sessions }: Props) {
  const [hideChecklist, setHideChecklist] = useState(false)
  const [loading, setLoading] = useState(false)
  const [recommendation, setRecommendation] = useState<{
    title: string; course: string; type: string; priorityScore: number; daysLeft: number; estimatedMinutes: number; label: string
  } | null>(null)
  const [reason, setReason] = useState('')

  const firstName = profile?.full_name?.split(' ')[0] || user?.email?.split('@')[0] || 'Student'

  // Weekly goals — tasks completed this week
  const now = new Date()
  const weekStart = new Date(now)
  weekStart.setDate(now.getDate() - now.getDay()) // Sunday
  weekStart.setHours(0, 0, 0, 0)
  const completedThisWeek = assignments.filter(a => a.status === 'submitted').length
  const weeklyGoal = Math.max(5, assignments.length) // dynamic goal: at least 5
  const weeklyPct = Math.min(100, Math.round((completedThisWeek / weeklyGoal) * 100))

  // Simple streak: count courses with active work (has non-submitted assignments)
  const activeDays = sessions.filter(s => s.status === 'completed').length
  const streak = activeDays + completedThisWeek

  const urgentItems = [
    ...exams.filter(e => { const d = daysUntil(e.exam_date); return d >= 0 && d <= 7 }).map(e => ({
      type: 'exam', title: (e.courses?.name || 'Exam'), subtitle: e.title, daysLeft: daysUntil(e.exam_date), color: e.courses?.color || '#6366f1',
    })),
    ...assignments.filter(a => { const d = daysUntil(a.due_date); return d >= 0 && d <= 3 && a.status !== 'submitted' }).map(a => ({
      type: 'assignment', title: a.title, subtitle: a.courses?.name || '', daysLeft: daysUntil(a.due_date), color: a.courses?.color || '#6366f1',
    })),
  ].sort((a, b) => a.daysLeft - b.daysLeft).slice(0, 5)

  const upcomingDeadlines = [
    ...assignments.filter(a => a.status !== 'submitted' && daysUntil(a.due_date) >= 0).slice(0, 4).map(a => ({
      title: a.title, course: a.courses?.name || '', date: a.due_date, type: 'assignment', color: a.courses?.color || '#6366f1',
    })),
    ...exams.filter(e => daysUntil(e.exam_date) >= 0).slice(0, 3).map(e => ({
      title: e.title, course: e.courses?.name || '', date: e.exam_date, type: 'exam', color: e.courses?.color || '#6366f1',
    })),
  ].sort((a, b) => parseLocalDate(a.date).getTime() - parseLocalDate(b.date).getTime()).slice(0, 6)

  async function runAgent() {
    setLoading(true)
    setRecommendation(null)
    setReason('')
    try {
      const res = await fetch('/api/ai/agent', { method: 'POST' })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        if (data.error === 'daily_limit') {
          setReason(`You've used all ${data.limit || 'your'} daily credits. ${data.plan === 'free' ? 'Upgrade for more.' : 'Resets at midnight.'}`)
        } else {
          setReason('Could not reach AI — please try again.')
        }
      } else {
        setRecommendation(data.recommendation)
        setReason(data.reason || data.message || '')
      }
    } catch {
      setReason('Could not reach AI — please try again.')
    }
    setLoading(false)
  }

  const hasCourse = courses.length > 0
  const hasDeadlines = assignments.length > 0 || exams.length > 0
  const showChecklist = !hideChecklist && !(hasCourse && hasDeadlines)

  const checklistSteps = [
    { done: hasCourse, label: hasCourse ? 'Course created' : 'Create a course', href: '/courses', cta: 'Add course' },
    { done: hasDeadlines, label: 'Add assignments & exams', href: courses[0] ? `/courses/${courses[0].id}` : '/courses', cta: 'Open course' },
    { done: false, label: 'Upload course materials', href: courses[0] ? `/courses/${courses[0].id}/materials` : '/courses', cta: 'Upload PDF' },
    { done: false, label: 'Chat with AI Tutor', href: '/ai', cta: 'Try now' },
  ]
  const completedCount = checklistSteps.filter(s => s.done).length

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl">

      {/* ── HEADER ── */}
      <div className="mb-7">
        <p className="text-sm font-medium mb-1" style={{ color: 'var(--fg-faint)' }}>{getGreeting()}</p>
        <h1 className="text-2xl sm:text-3xl font-black tracking-tight" style={{ color: 'var(--fg)' }}>
          {firstName}<span style={{ color: 'var(--fg-faint)' }}>.</span>
        </h1>
        <p className="text-sm mt-1" style={{ color: 'var(--fg-faint)' }}>
          {courses.length === 0 ? "Let's get you set up →" : `${courses.length} course${courses.length !== 1 ? 's' : ''} · ${assignments.filter(a => a.status !== 'submitted').length} pending`}
        </p>
      </div>

      {/* ── QUICK STATS (mobile) ── */}
      <div className="grid grid-cols-3 gap-2 mb-5 lg:hidden">
        {[
          { label: 'Courses', value: courses.length, color: '#818cf8', href: '/courses' },
          { label: 'Due soon', value: assignments.filter(a => { const d = daysUntil(a.due_date); return d >= 0 && d <= 7 && a.status !== 'submitted' }).length, color: '#fbbf24', href: '/schedule' },
          { label: 'Exams', value: exams.filter(e => daysUntil(e.exam_date) >= 0).length, color: '#f87171', href: '/calendar' },
        ].map(s => (
          <Link key={s.label} href={s.href} className={`${card} active:scale-95 transition-transform`} style={{ ...cardStyle, textAlign: 'center', padding: '14px 8px', display: 'block' }}>
            <div className="text-2xl font-black leading-none mb-1" style={{ color: s.color }}>{s.value}</div>
            <div className="text-[11px] font-semibold" style={{ color: 'var(--fg-faint)' }}>{s.label}</div>
          </Link>
        ))}
      </div>

      {/* ── MOTIVATION STRIP ── */}
      {courses.length > 0 && (
        <div className="flex gap-2.5 mb-5">
          {/* Streak */}
          <div className={`${card} flex-1 flex items-center gap-3 px-4 py-3`} style={cardStyle}>
            <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
              style={{ background: streak > 0 ? 'rgba(251,146,60,0.12)' : 'var(--bg-surface)' }}>
              <Flame size={16} style={{ color: streak > 0 ? '#fb923c' : 'var(--fg-faint)' }} />
            </div>
            <div>
              <div className="text-lg font-black leading-none" style={{ color: streak > 0 ? '#fb923c' : 'var(--fg-dim)' }}>{streak}</div>
              <div className="text-[11px] font-semibold" style={{ color: 'var(--fg-faint)' }}>Activity</div>
            </div>
          </div>
          {/* Weekly goal */}
          <div className={`${card} flex-[2] px-4 py-3`} style={cardStyle}>
            <div className="flex items-center justify-between mb-1.5">
              <div className="flex items-center gap-1.5">
                <TrendingUp size={12} style={{ color: weeklyPct >= 100 ? '#34d399' : '#818cf8' }} />
                <span className="text-[11px] font-bold" style={{ color: 'var(--fg-faint)' }}>Weekly Goal</span>
              </div>
              <span className="text-xs font-bold" style={{ color: weeklyPct >= 100 ? '#34d399' : 'var(--fg-dim)' }}>
                {completedThisWeek}/{weeklyGoal}
              </span>
            </div>
            <div className="h-2 rounded-full overflow-hidden" style={{ background: 'var(--bg-surface)' }}>
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${weeklyPct}%`,
                  background: weeklyPct >= 100 ? 'linear-gradient(90deg,#34d399,#10b981)' : 'linear-gradient(90deg,#818cf8,#6366f1)',
                }}
              />
            </div>
            <div className="text-[11px] mt-1" style={{ color: 'var(--fg-faint)' }}>
              {weeklyPct >= 100 ? 'Goal reached! Great work!' : `${weeklyGoal - completedThisWeek} tasks to go`}
            </div>
          </div>
        </div>
      )}

      {/* ── URGENT BANNER ── */}
        {urgentItems.length > 0 && (
          <div
            className={`${card} mb-5`}
            style={{ background: 'rgba(251,191,36,0.05)', border: '1px solid rgba(251,191,36,0.15)' }}
          >
            <div className={cardHeader} style={{ borderBottom: '1px solid rgba(251,191,36,0.1)' }}>
              <div className="flex items-center gap-2">
                <AlertTriangle size={13} className="text-amber-400" />
                <span className="text-xs font-bold text-amber-400 uppercase tracking-wider">Needs attention</span>
              </div>
            </div>
            <div className="divide-y" style={{ borderColor: 'var(--border-sub)' }}>
              {urgentItems.map((item, i) => (
                <div key={i} className="flex items-center gap-3 px-5 py-3">
                  <div className="w-1 h-8 rounded-full shrink-0" style={{ background: item.color }} />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold truncate" style={{ color: 'var(--fg)' }}>{item.title}</div>
                    <div className="text-xs" style={{ color: 'var(--fg-dim)' }}>{item.subtitle}</div>
                  </div>
                  <div className="shrink-0 text-xs font-bold px-2.5 py-1 rounded-lg"
                    style={item.daysLeft === 0 ? { background: 'rgba(239,68,68,0.12)', color: '#f87171' }
                      : item.daysLeft <= 2 ? { background: 'rgba(251,191,36,0.12)', color: '#fbbf24' }
                      : { background: 'var(--bg-surface)', color: 'var(--fg-dim)' }}>
                    {item.daysLeft === 0 ? 'TODAY' : item.daysLeft === 1 ? 'TMR' : `${item.daysLeft}d`}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

      {/* ── GETTING STARTED ── */}
        {showChecklist && (
          <div
            className={`${card} mb-5`}
            style={{ background: 'rgba(99,102,241,0.05)', border: '1px solid rgba(99,102,241,0.15)' }}
          >
            <div className={cardHeader} style={{ borderBottom: "1px solid rgba(99,102,241,0.1)" }}>
              <div className="flex items-center gap-3">
                <div className="flex gap-1">
                  {checklistSteps.map((s, i) => (
                    <div key={i} className="h-1 w-6 rounded-full transition-colors duration-300"
                      style={{ background: s.done ? '#6366f1' : 'var(--bg-input)' }} />
                  ))}
                </div>
                <span className="text-xs font-semibold" style={{ color: 'var(--fg-dim)' }}>
                  {completedCount}/{checklistSteps.length} done
                </span>
              </div>
              <button onClick={() => setHideChecklist(true)} aria-label="Dismiss checklist" style={{ color: 'var(--fg-faint)' }} className="hover:opacity-80 transition-opacity">
                <X size={14} />
              </button>
            </div>
            <div>
              {checklistSteps.map((step, i) => (
                <div key={i} className="flex items-center gap-3 px-5 py-3.5"
                  style={{ borderBottom: i < checklistSteps.length - 1 ? '1px solid var(--border-sub)' : 'none', opacity: step.done ? 0.45 : 1 }}>
                  {step.done
                    ? <CheckCircle2 size={16} className="text-indigo-400 shrink-0" />
                    : <Circle size={16} className="shrink-0" style={{ color: 'var(--fg-faint)' }} />}
                  <span className="flex-1 text-sm font-medium" style={{ color: step.done ? 'var(--fg-dim)' : 'var(--fg)', textDecoration: step.done ? 'line-through' : 'none' }}>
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
          </div>
        )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

        {/* ── MAIN COLUMN ── */}
        <div className="lg:col-span-2 space-y-5">

          {/* Study Recommendation */}
          <div className={card} style={cardStyle}>
            <div className={cardHeader} style={cardHeaderBorder}>
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-lg flex items-center justify-center" style={{ background: 'rgba(99,102,241,0.15)' }}>
                  <Zap size={12} className="text-indigo-400" />
                </div>
                <div>
                  <div className="text-xs font-bold text-indigo-400 uppercase tracking-wider">Study Recommendation</div>
                </div>
              </div>
              {(recommendation || reason) && !loading && (
                <button onClick={runAgent} className="text-xs font-semibold transition-colors"
                  style={{ color: 'var(--fg-faint)' }}>Refresh</button>
              )}
            </div>

            <div className="p-5">
              {!loading && !recommendation && !reason && (
                <div className="flex flex-col sm:flex-row items-center gap-4 py-2 sm:py-6">
                  <div className="hidden sm:flex w-12 h-12 rounded-2xl items-center justify-center shrink-0"
                    style={{ background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.2)' }}>
                    <Brain size={22} className="text-indigo-400" />
                  </div>
                  <p className="text-sm leading-relaxed flex-1 text-center sm:text-left" style={{ color: 'var(--fg-dim)' }}>
                    AI analyses your deadlines and performance to tell you what to study next.
                  </p>
                  <button onClick={runAgent}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-bold text-sm text-white transition-all active:scale-[0.97] shrink-0 w-full sm:w-auto justify-center"
                    style={{ background: 'linear-gradient(135deg,#6366f1,#4f46e5)', boxShadow: '0 4px 20px rgba(99,102,241,0.3)' }}>
                    <Sparkles size={14} />
                    What should I study?
                  </button>
                </div>
              )}

              {loading && (
                <div className="flex items-center justify-center gap-3 py-6">
                  <Loader2 size={18} className="text-indigo-400 animate-spin" />
                  <span className="text-sm font-medium" style={{ color: 'var(--fg-dim)' }}>Analysing your schedule…</span>
                </div>
              )}

              {!loading && recommendation && (
                <div>
                  <div className="rounded-xl p-4 mb-4"
                    style={{ background: 'rgba(99,102,241,0.07)', border: '1px solid rgba(99,102,241,0.2)' }}>
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div className="flex-1 min-w-0">
                        <div className="text-[10px] font-bold text-indigo-400 uppercase tracking-wider mb-1">
                          {recommendation.type === 'exam' ? 'Exam Prep · Most Urgent' : 'Assignment · Priority'}
                        </div>
                        <div className="text-base font-bold leading-snug" style={{ color: 'var(--fg)' }}>{recommendation.title}</div>
                        <div className="text-xs mt-0.5" style={{ color: 'var(--fg-dim)' }}>{recommendation.course}</div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-3xl font-black text-indigo-400 leading-none">{recommendation.priorityScore}</div>
                        <div className="text-[10px] mt-0.5" style={{ color: 'var(--fg-faint)' }}>priority</div>
                      </div>
                    </div>
                    <div className="flex gap-4 text-xs" style={{ color: 'var(--fg-dim)' }}>
                      <span className="flex items-center gap-1"><Clock size={11} /> {formatMinutes(recommendation.estimatedMinutes)}</span>
                      <span className="flex items-center gap-1"><Calendar size={11} /> {recommendation.daysLeft}d left</span>
                    </div>
                  </div>
                  {reason && (
                    <p className="text-sm leading-relaxed mb-4 pl-3"
                      style={{ color: 'var(--fg-dim)', borderLeft: '2px solid rgba(99,102,241,0.3)' }}>
                      {reason.slice(0, 280)}{reason.length > 280 ? '…' : ''}
                    </p>
                  )}
                  <Link href="/tools"
                    className="flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-sm text-white transition-all"
                    style={{ background: 'linear-gradient(135deg,#6366f1,#4f46e5)', boxShadow: '0 4px 16px rgba(99,102,241,0.25)' }}>
                    Start Studying <ArrowRight size={14} />
                  </Link>
                </div>
              )}

              {!loading && !recommendation && reason && (
                <div className="text-center py-4">
                  <p className="text-sm mb-3" style={{ color: 'var(--fg-dim)' }}>{reason}</p>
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
                  <div className="text-sm font-semibold" style={{ color: 'var(--fg)' }}>{a.label}</div>
                  <div className="text-xs" style={{ color: 'var(--fg-faint)' }}>{a.sub}</div>
                </div>
              </Link>
            ))}
          </div>

          {/* Today's sessions */}
          {sessions.length > 0 && (
            <div className={card} style={cardStyle}>
              <div className={cardHeader} style={cardHeaderBorder}>
                <span className="text-sm font-bold" style={{ color: 'var(--fg)' }}>Today&apos;s Sessions</span>
                <Link href="/calendar" className="text-xs font-semibold text-indigo-400 py-2 px-1 -my-2">View all</Link>
              </div>
              <div>
                {sessions.map((session, i) => (
                  <div key={session.id} className="flex items-center gap-3 px-5 py-3.5"
                    style={{ borderBottom: i < sessions.length - 1 ? '1px solid var(--border-sub)' : 'none' }}>
                    <div className="w-1 h-9 rounded-full shrink-0" style={{ background: session.courses?.color || '#6366f1' }} />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium truncate" style={{ color: 'var(--fg)' }}>{session.title}</div>
                      <div className="text-xs mt-0.5" style={{ color: 'var(--fg-dim)' }}>
                        {session.courses?.name} · {new Date(session.scheduled_start).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </div>
                    <div className="text-[10px] font-bold px-2 py-1 rounded-lg shrink-0"
                      style={session.status === 'completed'
                        ? { background: 'rgba(16,185,129,0.1)', color: '#34d399' }
                        : session.status === 'in_progress'
                        ? { background: 'rgba(99,102,241,0.1)', color: '#818cf8' }
                        : { background: 'var(--bg-surface)', color: 'var(--fg-faint)' }}>
                      {session.status.replaceAll('_', ' ')}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* My Courses */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-bold" style={{ color: 'var(--fg)' }}>My Courses</span>
              <Link href="/courses" className="text-xs font-semibold text-indigo-400 py-2 px-1 -my-2">Manage →</Link>
            </div>
            {courses.length > 0 ? (
              <div className="grid grid-cols-2 gap-2.5">
                {courses.slice(0, 4).map(course => (
                  <Link key={course.id} href={`/courses/${course.id}`}
                    className="rounded-2xl p-4 active:scale-[0.96] transition-all group"
                    style={cardStyle}>
                    <div className="flex items-start justify-between mb-4">
                      <div className="w-2.5 h-2.5 rounded-full mt-0.5" style={{ background: course.color || '#6366f1' }} />
                      <ChevronRight size={13} style={{ color: 'var(--fg-faint)' }} className="group-hover:opacity-70 transition-opacity" />
                    </div>
                    <div className="text-sm font-bold leading-snug" style={{ color: 'var(--fg)' }}>{course.name}</div>
                    {course.code && <div className="text-xs mt-0.5" style={{ color: 'var(--fg-faint)' }}>{course.code}</div>}
                  </Link>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl p-10 text-center"
                style={{ background: 'var(--bg-surface)', border: '1px dashed var(--border)' }}>
                <BookOpen size={26} style={{ color: 'var(--fg-faint)', margin: '0 auto 12px' }} />
                <div className="text-sm font-semibold mb-1" style={{ color: 'var(--fg)' }}>No courses yet</div>
                <div className="text-xs mb-4" style={{ color: 'var(--fg-faint)' }}>Add your semester courses to get started</div>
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
              <span className="text-sm font-bold" style={{ color: 'var(--fg)' }}>This Semester</span>
            </div>
            <div className="p-5 space-y-4">
              {[
                { label: 'Active courses', value: courses.length, icon: BookOpen, color: '#818cf8', href: '/courses' },
                { label: 'Pending work', value: assignments.filter(a => a.status !== 'submitted').length, icon: Target, color: '#fbbf24', href: '/schedule' },
                { label: 'Exams ahead', value: exams.filter(e => daysUntil(e.exam_date) >= 0).length, icon: Calendar, color: '#f87171', href: '/calendar' },
              ].map(s => (
                <Link key={s.label} href={s.href} className="flex items-center gap-3 rounded-xl p-1 -m-1 hover:bg-white/5 transition-colors">
                  <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
                    style={{ background: `${s.color}18` }}>
                    <s.icon size={14} style={{ color: s.color }} />
                  </div>
                  <div className="flex-1">
                    <div className="text-xs" style={{ color: 'var(--fg-dim)' }}>{s.label}</div>
                  </div>
                  <div className="text-lg font-black" style={{ color: 'var(--fg)' }}>{s.value}</div>
                </Link>
              ))}
            </div>
          </div>

          {/* Upcoming deadlines */}
          {upcomingDeadlines.length > 0 ? (
            <div className={card} style={cardStyle}>
              <div className={cardHeader} style={cardHeaderBorder}>
                <span className="text-sm font-bold" style={{ color: 'var(--fg)' }}>Deadlines</span>
                <Link href="/schedule" className="text-xs font-semibold text-indigo-400 py-2 px-1 -my-2">See all</Link>
              </div>
              <div>
                {upcomingDeadlines.map((item, i) => {
                  const days = daysUntil(item.date)
                  return (
                    <div key={i} className="flex items-center gap-3 px-5 py-3"
                      style={{ borderBottom: i < upcomingDeadlines.length - 1 ? '1px solid var(--border-sub)' : 'none' }}>
                      <div className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: item.color }} />
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-semibold truncate" style={{ color: 'var(--fg)' }}>{item.title}</div>
                        <div className="text-[10px]" style={{ color: 'var(--fg-faint)' }}>{item.course}</div>
                      </div>
                      <div className="text-[11px] font-bold shrink-0"
                        style={{ color: days <= 2 ? '#f87171' : days <= 5 ? '#fbbf24' : 'var(--fg-dim)' }}>
                        {days === 0 ? 'Today' : days === 1 ? 'Tmr' : formatDate(item.date)}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          ) : (
            <div className="rounded-2xl p-5 text-center" style={{ background: 'var(--bg-surface)', border: '1px dashed var(--border)' }}>
              <p className="text-xs" style={{ color: 'var(--fg-faint)' }}>No upcoming deadlines</p>
            </div>
          )}

        </div>
      </div>

      {/* ── DEADLINES (mobile) ── */}
      {upcomingDeadlines.length > 0 && (
        <div className={`${card} mt-5 lg:hidden`} style={cardStyle}>
          <div className={cardHeader} style={cardHeaderBorder}>
            <span className="text-sm font-bold" style={{ color: 'var(--fg)' }}>Deadlines</span>
            <Link href="/schedule" className="text-xs font-semibold text-indigo-400 py-2 px-1 -my-2">See all</Link>
          </div>
          <div>
            {upcomingDeadlines.slice(0, 4).map((item, i) => {
              const days = daysUntil(item.date)
              return (
                <div key={i} className="flex items-center gap-3 px-5 py-3.5"
                  style={{ borderBottom: i < Math.min(upcomingDeadlines.length, 4) - 1 ? '1px solid var(--border-sub)' : 'none' }}>
                  <div className="w-1 h-9 rounded-full shrink-0" style={{ background: item.color }} />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold truncate" style={{ color: 'var(--fg)' }}>{item.title}</div>
                    <div className="text-xs" style={{ color: 'var(--fg-dim)' }}>{item.course}</div>
                  </div>
                  <div className="shrink-0 text-xs font-bold px-2.5 py-1 rounded-lg"
                    style={days === 0 ? { background: 'rgba(239,68,68,0.12)', color: '#f87171' }
                      : days <= 2 ? { background: 'rgba(251,191,36,0.12)', color: '#fbbf24' }
                      : { background: 'var(--bg-surface)', color: 'var(--fg-dim)' }}>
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
