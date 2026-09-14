import { createServerSupabaseClient } from '@/lib/supabase/server'
import { redirect, notFound } from 'next/navigation'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import CourseKnowledgeBase from '@/components/courses/CourseKnowledgeBase'
import ChatInterface from '@/components/ai/ChatInterface'
import { Badge } from '@/components/ui/badge'
import { daysUntil, formatDate } from '@/lib/utils'
import { CalendarDays, BookOpen, Clock } from 'lucide-react'

export default async function CourseDetailPage({ params }: { params: { id: string } }) {
  const supabase = createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const [courseRes, documentsRes, assignmentsRes, examsRes] = await Promise.all([
    supabase.from('courses').select('*').eq('id', params.id).eq('user_id', user.id).single(),
    supabase.from('documents').select('*').eq('course_id', params.id).eq('user_id', user.id).order('created_at', { ascending: false }),
    supabase.from('assignments').select('*').eq('course_id', params.id).eq('user_id', user.id).order('due_date'),
    supabase.from('exams').select('*').eq('course_id', params.id).eq('user_id', user.id).order('exam_date'),
  ])

  if (!courseRes.data) notFound()

  const course = courseRes.data
  const documents = documentsRes.data || []
  const assignments = assignmentsRes.data || []
  const exams = examsRes.data || []

  return (
    <div className="p-6 max-w-5xl mx-auto">
      {/* Course Header */}
      <div className="flex items-start gap-4 mb-8">
        <div
          className="w-14 h-14 rounded-2xl flex items-center justify-center text-2xl flex-shrink-0"
          style={{ backgroundColor: course.color + '20', border: `1px solid ${course.color}40` }}
        >
          {course.icon}
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-2xl font-bold text-zinc-100">{course.name}</h1>
            {course.code && <Badge variant="default">{course.code}</Badge>}
            <Badge variant={course.difficulty === 'hard' ? 'danger' : course.difficulty === 'medium' ? 'warning' : 'success'}>
              {course.difficulty}
            </Badge>
          </div>
          <div className="flex items-center gap-4 mt-2 text-sm text-zinc-500">
            {course.professor && <span>Prof. {course.professor}</span>}
            <div className="flex items-center gap-1"><Clock size={13} />{course.weekly_hours}h/week</div>
            <div className="flex items-center gap-1"><BookOpen size={13} />{documents.length} documents</div>
            <span>Target: {course.target_grade}</span>
          </div>
        </div>
      </div>

      <Tabs defaultValue="overview">
        <TabsList className="mb-6">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="materials">Materials ({documents.length})</TabsTrigger>
          <TabsTrigger value="assignments">Assignments ({assignments.length})</TabsTrigger>
          <TabsTrigger value="ai">AI Tutor</TabsTrigger>
        </TabsList>

        <TabsContent value="overview">
          <div className="grid md:grid-cols-2 gap-6">
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
              <h3 className="font-semibold text-zinc-100 mb-4">Upcoming Exams</h3>
              {exams.length === 0 ? (
                <p className="text-zinc-500 text-sm">No exams scheduled</p>
              ) : (
                <div className="space-y-3">
                  {exams.map(exam => {
                    const days = daysUntil(exam.exam_date)
                    return (
                      <div key={exam.id} className="flex items-center justify-between p-3 bg-zinc-800/50 rounded-lg">
                        <div>
                          <div className="text-sm font-medium text-zinc-200">{exam.title}</div>
                          <div className="text-xs text-zinc-500">{formatDate(exam.exam_date)} · {exam.weight}% of grade</div>
                        </div>
                        <Badge variant={days <= 3 ? 'danger' : days <= 7 ? 'warning' : 'default'}>
                          {days <= 0 ? 'Past' : `${days}d`}
                        </Badge>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
              <h3 className="font-semibold text-zinc-100 mb-4">Upcoming Assignments</h3>
              {assignments.filter(a => a.status !== 'submitted').length === 0 ? (
                <p className="text-zinc-500 text-sm">No pending assignments</p>
              ) : (
                <div className="space-y-3">
                  {assignments.filter(a => a.status !== 'submitted').slice(0, 5).map(a => {
                    const days = daysUntil(a.due_date)
                    return (
                      <div key={a.id} className="flex items-center justify-between p-3 bg-zinc-800/50 rounded-lg">
                        <div>
                          <div className="text-sm font-medium text-zinc-200">{a.title}</div>
                          <div className="text-xs text-zinc-500">{formatDate(a.due_date)}</div>
                        </div>
                        <Badge variant={days <= 2 ? 'danger' : days <= 5 ? 'warning' : 'default'}>
                          {days <= 0 ? 'Overdue' : `${days}d`}
                        </Badge>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

            {course.professor && (
              <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
                <h3 className="font-semibold text-zinc-100 mb-4">Professor Info</h3>
                <div className="space-y-2 text-sm text-zinc-400">
                  <p><span className="text-zinc-500">Name:</span> {course.professor}</p>
                  {course.professor_email && <p><span className="text-zinc-500">Email:</span> {course.professor_email}</p>}
                  {course.professor_office && <p><span className="text-zinc-500">Office:</span> {course.professor_office}</p>}
                  {course.professor_hours && <p><span className="text-zinc-500">Hours:</span> {course.professor_hours}</p>}
                </div>
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="materials">
          <CourseKnowledgeBase
            courseId={course.id}
            userId={user.id}
            initialDocuments={documents}
          />
        </TabsContent>

        <TabsContent value="assignments">
          <div className="space-y-3">
            {assignments.length === 0 ? (
              <div className="text-center py-10">
                <CalendarDays size={32} className="text-zinc-700 mx-auto mb-2" />
                <p className="text-zinc-500 text-sm">No assignments for this course yet.</p>
              </div>
            ) : (
              assignments.map(a => {
                const days = daysUntil(a.due_date)
                return (
                  <div key={a.id} className="flex items-center gap-4 p-4 bg-zinc-900 border border-zinc-800 rounded-xl">
                    <div className="flex-1">
                      <div className="text-sm font-medium text-zinc-200">{a.title}</div>
                      {a.description && <p className="text-xs text-zinc-500 mt-0.5 line-clamp-1">{a.description}</p>}
                      <div className="text-xs text-zinc-500 mt-1">{formatDate(a.due_date)} · {a.estimated_hours}h estimated</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={a.importance === 'critical' ? 'danger' : a.importance === 'high' ? 'warning' : 'default'}>
                        {a.importance}
                      </Badge>
                      <Badge variant={a.status === 'submitted' ? 'success' : a.status === 'in_progress' ? 'info' : 'default'}>
                        {a.status.replace('_', ' ')}
                      </Badge>
                      <span className={`text-xs ${days <= 2 ? 'text-red-400' : days <= 5 ? 'text-amber-400' : 'text-zinc-500'}`}>
                        {days <= 0 ? 'Overdue' : `${days}d`}
                      </span>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </TabsContent>

        <TabsContent value="ai">
          <div className="h-[600px] bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
            <ChatInterface
              courses={[{ id: course.id, name: course.name, color: course.color }]}
              initialCourseId={course.id}
            />
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
