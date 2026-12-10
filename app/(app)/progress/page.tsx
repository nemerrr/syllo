import type { Metadata } from 'next'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { TrendingUp, BookOpen, CheckCircle2, Target, Brain, Trophy } from 'lucide-react'
import { parseLocalDate } from '@/lib/utils'

export const metadata: Metadata = { title: 'Progress' }

export default async function ProgressPage() {
  const supabase = createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const fallback = { data: null }
  const [coursesRes, assignmentsRes, examsRes, quizAttemptsRes, topicProgressRes] = await Promise.all([
    supabase.from('courses').select('*').eq('user_id', user.id).eq('is_active', true).then(r => r, () => fallback),
    supabase.from('assignments').select('*').eq('user_id', user.id).then(r => r, () => fallback),
    supabase.from('exams').select('*').eq('user_id', user.id).then(r => r, () => fallback),
    supabase.from('quiz_attempts').select('*').eq('user_id', user.id).order('completed_at', { ascending: false }).limit(20).then(r => r, () => fallback),
    supabase.from('topic_progress').select('*').eq('user_id', user.id).order('mastery_score', { ascending: false }).then(r => r, () => fallback),
  ])

  const courses = coursesRes.data || []
  const assignments = assignmentsRes.data || []
  const exams = examsRes.data || []
  const attempts = quizAttemptsRes.data || []
  const topics = topicProgressRes.data || []

  const submitted = assignments.filter(a => a.status === 'submitted').length
  const total = assignments.length
  const completionRate = total > 0 ? Math.round((submitted / total) * 100) : 0

  const completedExams = exams.filter(e => e.status === 'completed')
  const avgScore = completedExams.length > 0
    ? Math.round(completedExams.reduce((s, e) => s + (e.score || 0), 0) / completedExams.length)
    : null

  const avgQuizScore = attempts.length > 0
    ? Math.round(attempts.reduce((s, a) => s + a.score, 0) / attempts.length)
    : null

  function scoreColor(score: number | null) {
    if (score === null) return 'text-zinc-400'
    if (score >= 80) return 'text-emerald-400'
    if (score >= 60) return 'text-amber-400'
    return 'text-red-400'
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-5xl mx-auto">

      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-2 mb-1">
          <TrendingUp size={16} className="text-indigo-400" />
          <span className="text-xs font-bold text-indigo-400 uppercase tracking-widest">Analytics</span>
        </div>
        <h1 className="text-2xl font-black tracking-tight" style={{ color: 'var(--fg)' }}>Your Progress</h1>
        <p className="text-sm mt-1" style={{ color: 'var(--fg-faint)' }}>
          {courses.length} course{courses.length !== 1 ? 's' : ''} · {attempts.length} quiz{attempts.length !== 1 ? 'zes' : ''} taken
        </p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-8">
        {[
          {
            icon: BookOpen,
            label: 'Active Courses',
            value: String(courses.length),
            color: 'text-indigo-400',
            bg: 'bg-indigo-500/10',
            border: 'border-indigo-500/20',
          },
          {
            icon: CheckCircle2,
            label: 'Assignments Done',
            value: `${completionRate}%`,
            color: 'text-emerald-400',
            bg: 'bg-emerald-500/10',
            border: 'border-emerald-500/20',
          },
          {
            icon: Target,
            label: 'Avg Exam Score',
            value: avgScore !== null ? `${avgScore}%` : '—',
            color: scoreColor(avgScore),
            bg: avgScore !== null && avgScore >= 80 ? 'bg-emerald-500/10' : avgScore !== null && avgScore >= 60 ? 'bg-amber-500/10' : 'bg-zinc-800/60',
            border: 'border-zinc-700/50',
          },
          {
            icon: Brain,
            label: 'Avg Quiz Score',
            value: avgQuizScore !== null ? `${avgQuizScore}%` : '—',
            color: scoreColor(avgQuizScore),
            bg: 'bg-violet-500/10',
            border: 'border-violet-500/20',
          },
        ].map((stat) => (
          <div key={stat.label} className={`${stat.bg} border ${stat.border} rounded-2xl p-4`}>
            <div className={`w-8 h-8 rounded-xl ${stat.bg} flex items-center justify-center mb-3`}>
              <stat.icon size={16} className={stat.color} />
            </div>
            <div className={`text-2xl font-black ${stat.color} leading-none mb-1`}>{stat.value}</div>
            <div className="text-xs text-zinc-500 font-medium">{stat.label}</div>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        {/* Course breakdown */}
        <div className="rounded-2xl overflow-hidden" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
          <div className="px-5 py-4" style={{ borderBottom: '1px solid var(--border-sub)' }}>
            <h2 className="font-bold text-zinc-100 text-sm">Course Completion</h2>
          </div>
          <div className="p-5">
            {courses.length === 0 ? (
              <p className="text-zinc-600 text-sm">Add courses to see breakdown</p>
            ) : (
              <div className="space-y-4">
                {courses.map(course => {
                  const courseAssignments = assignments.filter(a => a.course_id === course.id)
                  const done = courseAssignments.filter(a => a.status === 'submitted').length
                  const rate = courseAssignments.length > 0 ? Math.round((done / courseAssignments.length) * 100) : 0
                  return (
                    <div key={course.id}>
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 rounded-full shrink-0" style={{ background: course.color || '#6366f1' }} />
                          <span className="text-sm font-medium text-zinc-300 truncate max-w-[140px]">{course.name}</span>
                        </div>
                        <span className="text-xs font-semibold text-zinc-500 shrink-0">{done}/{courseAssignments.length}</span>
                      </div>
                      <div className="h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{ width: `${rate}%`, background: course.color || '#6366f1' }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        {/* Topic mastery */}
        <div className="rounded-2xl overflow-hidden" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
          <div className="px-5 py-4" style={{ borderBottom: '1px solid var(--border-sub)' }}>
            <h2 className="font-bold text-zinc-100 text-sm">Topic Mastery</h2>
          </div>
          <div className="p-5">
            {topics.length === 0 ? (
              <div className="text-center py-8">
                <Brain size={28} className="text-zinc-700 mx-auto mb-3" />
                <p className="text-zinc-500 text-sm">Take quizzes to track topic mastery</p>
              </div>
            ) : (
              <div className="space-y-3">
                {topics.slice(0, 8).map(t => {
                  const score = Math.round(t.mastery_score)
                  const barColor = score >= 80 ? '#10b981' : score >= 60 ? '#f59e0b' : '#ef4444'
                  return (
                    <div key={t.id}>
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-sm text-zinc-300 truncate max-w-[180px]">{t.topic}</span>
                        <span className="text-xs font-bold shrink-0" style={{ color: barColor }}>{score}%</span>
                      </div>
                      <div className="h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{ width: `${score}%`, background: barColor }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        {/* Recent quiz attempts */}
        <div className="rounded-2xl overflow-hidden" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
          <div className="px-5 py-4" style={{ borderBottom: '1px solid var(--border-sub)' }}>
            <h2 className="font-bold text-zinc-100 text-sm">Recent Quizzes</h2>
          </div>
          <div className="divide-y divide-zinc-800/40">
            {attempts.length === 0 ? (
              <div className="p-5">
                <p className="text-zinc-600 text-sm">No quiz attempts yet</p>
              </div>
            ) : (
              attempts.slice(0, 6).map(a => {
                const score = Math.round(a.score)
                const barColor = score >= 80 ? '#10b981' : score >= 60 ? '#f59e0b' : '#ef4444'
                return (
                  <div key={a.id} className="flex items-center justify-between px-5 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0" style={{ background: `${barColor}18`, border: `1px solid ${barColor}30` }}>
                        <Brain size={14} style={{ color: barColor }} />
                      </div>
                      <div>
                        <div className="text-sm font-medium text-zinc-300">Quiz attempt</div>
                        <div className="text-xs text-zinc-600">{parseLocalDate(a.completed_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</div>
                      </div>
                    </div>
                    <div className="text-sm font-black" style={{ color: barColor }}>{score}%</div>
                  </div>
                )
              })
            )}
          </div>
        </div>

        {/* Exam scores */}
        <div className="rounded-2xl overflow-hidden" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
          <div className="px-5 py-4 border-b border-zinc-800/50 flex items-center justify-between">
            <h2 className="font-bold text-zinc-100 text-sm">Exam Scores</h2>
            {completedExams.length > 0 && (
              <div className="flex items-center gap-1.5">
                <Trophy size={12} className="text-amber-400" />
                <span className="text-xs font-semibold text-amber-400">{completedExams.length} completed</span>
              </div>
            )}
          </div>
          <div className="divide-y divide-zinc-800/40">
            {completedExams.length === 0 ? (
              <div className="p-5">
                <p className="text-zinc-600 text-sm">No completed exams yet</p>
              </div>
            ) : (
              completedExams.map(e => {
                const score = e.score ?? null
                const barColor = score !== null && score >= 80 ? '#10b981' : score !== null && score >= 60 ? '#f59e0b' : '#ef4444'
                return (
                  <div key={e.id} className="flex items-center justify-between px-5 py-3.5">
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-semibold text-zinc-200 truncate">{e.title}</div>
                      <div className="text-xs text-zinc-600">{e.weight}% of final grade</div>
                    </div>
                    <div className="shrink-0 ml-3">
                      {score !== null ? (
                        <span className="text-sm font-black" style={{ color: barColor }}>{score}%</span>
                      ) : (
                        <span className="text-xs text-zinc-500">Pending</span>
                      )}
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
