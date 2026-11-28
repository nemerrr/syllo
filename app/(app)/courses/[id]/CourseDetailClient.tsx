'use client'

import { useState } from 'react'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import CourseKnowledgeBase from '@/components/courses/CourseKnowledgeBase'
import ChatInterface from '@/components/ai/ChatInterface'
import QuickAddForm from '@/components/courses/QuickAddForm'
import { Badge } from '@/components/ui/badge'
import { daysUntil, formatDate } from '@/lib/utils'
import { CalendarDays, BookOpen, Clock, Brain } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

interface Course {
  id: string; name: string; code?: string; professor?: string; professor_email?: string
  professor_office?: string; professor_hours?: string; color: string; icon: string
  difficulty: string; weekly_hours: number; target_grade: string
}
interface Assignment { id: string; title: string; description?: string; due_date: string; estimated_hours?: number; importance: string; status: string }
interface Exam { id: string; title: string; exam_date: string; weight?: number; status: string; score?: number }
interface Document { id: string; name: string; status: string; file_type: string; file_size: number; page_count: number; summary: string | null; created_at: string }

interface Props {
  course: Course
  userId: string
  initialDocuments: Document[]
  initialAssignments: Assignment[]
  initialExams: Exam[]
}

export default function CourseDetailClient({ course, userId, initialDocuments, initialAssignments, initialExams }: Props) {
  const [assignments, setAssignments] = useState(initialAssignments)
  const [exams, setExams] = useState(initialExams)

  async function refreshAssignments() {
    const supabase = createClient()
    const { data } = await supabase.from('assignments').select('*').eq('course_id', course.id).order('due_date')
    setAssignments(data || [])
  }

  async function refreshExams() {
    const supabase = createClient()
    const { data } = await supabase.from('exams').select('*').eq('course_id', course.id).order('exam_date')
    setExams(data || [])
  }

  async function updateAssignmentStatus(id: string, status: string) {
    try {
      const supabase = createClient()
      const { error } = await supabase.from('assignments').update({ status }).eq('id', id)
      if (error) return
      setAssignments(prev => prev.map(a => a.id === id ? { ...a, status } : a))
    } catch { /* silent — optimistic update skipped on error */ }
  }

  return (
    <div className="p-4 sm:p-6 max-w-5xl mx-auto">
      {/* Course Header */}
      <div className="flex items-start gap-4 mb-6">
        <div
          className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center text-xl sm:text-2xl flex-shrink-0"
          style={{ backgroundColor: course.color + '20', border: `1px solid ${course.color}40` }}
        >
          {course.icon}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-xl sm:text-2xl font-bold" style={{ color: 'var(--fg)' }}>{course.name}</h1>
            {course.code && <Badge variant="default">{course.code}</Badge>}
            <Badge variant={course.difficulty === 'hard' ? 'danger' : course.difficulty === 'medium' ? 'warning' : 'success'}>
              {course.difficulty}
            </Badge>
          </div>
          <div className="flex items-center gap-3 mt-1.5 text-sm flex-wrap" style={{ color: 'var(--fg-dim)' }}>
            {course.professor && <span>Prof. {course.professor}</span>}
            <span className="flex items-center gap-1"><Clock size={12} />{course.weekly_hours}h/week</span>
            <span className="flex items-center gap-1"><BookOpen size={12} />{initialDocuments.length} docs</span>
            <span>Target: {course.target_grade}</span>
          </div>
        </div>
      </div>

      <Tabs defaultValue="overview">
        <TabsList className="mb-5 overflow-x-auto scrollbar-hide flex-nowrap">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="materials">Materials ({initialDocuments.length})</TabsTrigger>
          <TabsTrigger value="assignments">Assignments ({assignments.length})</TabsTrigger>
          <TabsTrigger value="ai"><Brain size={13} className="mr-1" />AI Tutor</TabsTrigger>
        </TabsList>

        {/* OVERVIEW TAB */}
        <TabsContent value="overview">
          <div className="grid md:grid-cols-2 gap-4">
            {/* Exams */}
            <div className="rounded-xl p-5" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold" style={{ color: 'var(--fg)' }}>Exams</h3>
                <QuickAddForm courseId={course.id} type="exam" onSuccess={refreshExams} />
              </div>
              {exams.length === 0 ? (
                <p className="text-sm" style={{ color: 'var(--fg-dim)' }}>No exams yet — add your first exam above.</p>
              ) : (
                <div className="space-y-2">
                  {exams.map(exam => {
                    const days = daysUntil(exam.exam_date)
                    return (
                      <div key={exam.id} className="flex items-center justify-between p-3 rounded-lg" style={{ background: 'var(--bg-surface)' }}>
                        <div>
                          <div className="text-sm font-medium" style={{ color: 'var(--fg)' }}>{exam.title}</div>
                          <div className="text-xs" style={{ color: 'var(--fg-dim)' }}>{formatDate(exam.exam_date)} · {exam.weight}% of grade</div>
                        </div>
                        <Badge variant={days <= 3 ? 'danger' : days <= 7 ? 'warning' : 'default'}>
                          {days < 0 ? 'Past' : days === 0 ? 'Today' : `${days}d`}
                        </Badge>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

            {/* Assignments summary */}
            <div className="rounded-xl p-5" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold" style={{ color: 'var(--fg)' }}>Assignments</h3>
                <QuickAddForm courseId={course.id} type="assignment" onSuccess={refreshAssignments} />
              </div>
              {assignments.filter(a => a.status !== 'submitted').length === 0 ? (
                <p className="text-sm" style={{ color: 'var(--fg-dim)' }}>All done! No pending assignments.</p>
              ) : (
                <div className="space-y-2">
                  {assignments.filter(a => a.status !== 'submitted').slice(0, 5).map(a => {
                    const days = daysUntil(a.due_date)
                    return (
                      <div key={a.id} className="flex items-center justify-between p-3 rounded-lg" style={{ background: 'var(--bg-surface)' }}>
                        <div>
                          <div className="text-sm font-medium" style={{ color: 'var(--fg)' }}>{a.title}</div>
                          <div className="text-xs" style={{ color: 'var(--fg-dim)' }}>{formatDate(a.due_date)}</div>
                        </div>
                        <Badge variant={days <= 2 ? 'danger' : days <= 5 ? 'warning' : 'default'}>
                          {days < 0 ? 'Overdue' : days === 0 ? 'Today' : `${days}d`}
                        </Badge>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

            {/* Professor info */}
            {course.professor && (
              <div className="rounded-xl p-5" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
                <h3 className="font-semibold mb-3" style={{ color: 'var(--fg)' }}>Professor</h3>
                <div className="space-y-1.5 text-sm" style={{ color: 'var(--fg-dim)' }}>
                  <p>{course.professor}</p>
                  {course.professor_email && <p className="text-indigo-400">{course.professor_email}</p>}
                  {course.professor_office && <p>Office: {course.professor_office}</p>}
                  {course.professor_hours && <p>Hours: {course.professor_hours}</p>}
                </div>
              </div>
            )}
          </div>
        </TabsContent>

        {/* MATERIALS TAB */}
        <TabsContent value="materials">
          <CourseKnowledgeBase courseId={course.id} userId={userId} initialDocuments={initialDocuments} />
        </TabsContent>

        {/* ASSIGNMENTS TAB */}
        <TabsContent value="assignments">
          <div className="space-y-3">
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-semibold" style={{ color: 'var(--fg)' }}>All Assignments</h3>
              <QuickAddForm courseId={course.id} type="assignment" onSuccess={refreshAssignments} />
            </div>
            {assignments.length === 0 ? (
              <div className="text-center py-12">
                <CalendarDays size={32} className="mx-auto mb-2" style={{ color: 'var(--fg-faint)' }} />
                <p className="text-sm" style={{ color: 'var(--fg-dim)' }}>No assignments yet. Add your first one above.</p>
              </div>
            ) : (
              assignments.map(a => {
                const days = daysUntil(a.due_date)
                return (
                  <div key={a.id} className="flex items-center gap-3 p-4 rounded-xl" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
                    <button
                      onClick={() => updateAssignmentStatus(a.id, a.status === 'submitted' ? 'not_started' : 'submitted')}
                      className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 transition-colors active:scale-90"
                    >
                      <div className={`w-5 h-5 rounded-full border-2 transition-colors ${
                        a.status === 'submitted' ? 'bg-emerald-500 border-emerald-500' : ''
                      }`} style={a.status !== 'submitted' ? { borderColor: 'var(--border)' } : undefined} />
                    </button>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium" style={{ color: a.status === 'submitted' ? 'var(--fg-faint)' : 'var(--fg)', textDecoration: a.status === 'submitted' ? 'line-through' : 'none' }}>{a.title}</div>
                      {a.description && <p className="text-xs mt-0.5 line-clamp-1" style={{ color: 'var(--fg-dim)' }}>{a.description}</p>}
                      <div className="text-xs mt-1" style={{ color: 'var(--fg-dim)' }}>{formatDate(a.due_date)} · {a.estimated_hours}h</div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge variant={a.importance === 'critical' ? 'danger' : a.importance === 'high' ? 'warning' : 'default'}>
                        {a.importance}
                      </Badge>
                      <span className="text-xs" style={{ color: days < 0 ? '#f87171' : days <= 2 ? '#f87171' : days <= 5 ? '#fbbf24' : 'var(--fg-dim)' }}>
                        {days < 0 ? 'Overdue' : days === 0 ? 'Today' : `${days}d`}
                      </span>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </TabsContent>

        {/* AI TAB */}
        <TabsContent value="ai">
          <div className="h-[600px] rounded-xl overflow-hidden" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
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
