import { createServerSupabaseClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { Card, CardHeader, CardContent, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { TrendingUp, BookOpen, CheckCircle2, Target } from 'lucide-react'

export default async function ProgressPage() {
  const supabase = createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const [coursesRes, assignmentsRes, examsRes, quizAttemptsRes, topicProgressRes] = await Promise.all([
    supabase.from('courses').select('*').eq('user_id', user.id).eq('is_active', true),
    supabase.from('assignments').select('*').eq('user_id', user.id),
    supabase.from('exams').select('*').eq('user_id', user.id),
    supabase.from('quiz_attempts').select('*').eq('user_id', user.id).order('completed_at', { ascending: false }).limit(10),
    supabase.from('topic_progress').select('*').eq('user_id', user.id).order('mastery_score', { ascending: false }),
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

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-zinc-100">Progress</h1>
        <p className="text-zinc-500 text-sm mt-1">Track your academic performance</p>
      </div>

      {/* Overview stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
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
            <div className="w-9 h-9 bg-emerald-500/10 rounded-lg flex items-center justify-center">
              <CheckCircle2 size={16} className="text-emerald-400" />
            </div>
            <div>
              <div className="text-xl font-bold text-zinc-100">{completionRate}%</div>
              <div className="text-xs text-zinc-500">Assignment rate</div>
            </div>
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-amber-500/10 rounded-lg flex items-center justify-center">
              <Target size={16} className="text-amber-400" />
            </div>
            <div>
              <div className="text-xl font-bold text-zinc-100">{avgScore !== null ? `${avgScore}%` : '—'}</div>
              <div className="text-xs text-zinc-500">Avg exam score</div>
            </div>
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-violet-500/10 rounded-lg flex items-center justify-center">
              <TrendingUp size={16} className="text-violet-400" />
            </div>
            <div>
              <div className="text-xl font-bold text-zinc-100">{avgQuizScore !== null ? `${avgQuizScore}%` : '—'}</div>
              <div className="text-xs text-zinc-500">Avg quiz score</div>
            </div>
          </div>
        </Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Course breakdown */}
        <Card>
          <CardHeader><CardTitle>Course Breakdown</CardTitle></CardHeader>
          <CardContent>
            {courses.length === 0 ? (
              <p className="text-zinc-500 text-sm">No courses yet</p>
            ) : (
              <div className="space-y-4">
                {courses.map(course => {
                  const courseAssignments = assignments.filter(a => a.course_id === course.id)
                  const submitted = courseAssignments.filter(a => a.status === 'submitted').length
                  const rate = courseAssignments.length > 0 ? Math.round((submitted / courseAssignments.length) * 100) : 0

                  return (
                    <div key={course.id}>
                      <div className="flex items-center justify-between mb-1.5">
                        <div className="flex items-center gap-2">
                          <span className="text-sm">{course.icon}</span>
                          <span className="text-sm font-medium text-zinc-300">{course.name}</span>
                        </div>
                        <span className="text-xs text-zinc-500">{submitted}/{courseAssignments.length}</span>
                      </div>
                      <Progress value={rate} />
                    </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Topic mastery */}
        <Card>
          <CardHeader><CardTitle>Topic Mastery</CardTitle></CardHeader>
          <CardContent>
            {topics.length === 0 ? (
              <div className="text-center py-6">
                <p className="text-zinc-500 text-sm">Take quizzes to see your topic mastery scores.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {topics.slice(0, 8).map(t => (
                  <div key={t.id}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm text-zinc-300">{t.topic}</span>
                      <span className="text-xs text-zinc-500">{Math.round(t.mastery_score)}%</span>
                    </div>
                    <Progress
                      value={t.mastery_score}
                      indicatorClassName={t.mastery_score >= 80 ? 'bg-emerald-500' : t.mastery_score >= 60 ? 'bg-amber-500' : 'bg-red-500'}
                    />
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent quiz attempts */}
        <Card>
          <CardHeader><CardTitle>Recent Quiz Attempts</CardTitle></CardHeader>
          <CardContent>
            {attempts.length === 0 ? (
              <p className="text-zinc-500 text-sm">No quiz attempts yet.</p>
            ) : (
              <div className="space-y-2">
                {attempts.map(a => (
                  <div key={a.id} className="flex items-center justify-between p-3 bg-zinc-800/30 rounded-lg">
                    <div className="text-sm text-zinc-300">{new Date(a.completed_at).toLocaleDateString()}</div>
                    <div className="flex items-center gap-2">
                      <Badge variant={a.score >= 80 ? 'success' : a.score >= 60 ? 'warning' : 'danger'}>
                        {Math.round(a.score)}%
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Exam scores */}
        <Card>
          <CardHeader><CardTitle>Exam Scores</CardTitle></CardHeader>
          <CardContent>
            {completedExams.length === 0 ? (
              <p className="text-zinc-500 text-sm">No completed exams yet.</p>
            ) : (
              <div className="space-y-2">
                {completedExams.map(e => (
                  <div key={e.id} className="flex items-center justify-between p-3 bg-zinc-800/30 rounded-lg">
                    <div>
                      <div className="text-sm font-medium text-zinc-200">{e.title}</div>
                      <div className="text-xs text-zinc-500">{e.weight}% of grade</div>
                    </div>
                    <Badge variant={(e.score || 0) >= 80 ? 'success' : (e.score || 0) >= 60 ? 'warning' : 'danger'}>
                      {e.score !== null ? `${e.score}%` : 'N/A'}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
