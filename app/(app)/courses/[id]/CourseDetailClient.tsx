'use client'

import { useState } from 'react'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import CourseKnowledgeBase from '@/components/courses/CourseKnowledgeBase'
import ChatInterface from '@/components/ai/ChatInterface'
import QuickAddForm from '@/components/courses/QuickAddForm'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { daysUntil, formatDate } from '@/lib/utils'
import { CalendarDays, BookOpen, Clock, Brain, Trash2, Pencil, MoreVertical, X, Trophy, Archive } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { haptic } from '@/lib/haptics'
import CourseForm from '@/components/courses/CourseForm'
import ConfirmDialog from '@/components/ui/confirm-dialog'
import SwipeableRow from '@/components/ui/SwipeableRow'

interface Course {
  id: string; name: string; code?: string; professor?: string; professor_email?: string
  professor_office?: string; professor_hours?: string; color: string; icon: string
  difficulty: string; weekly_hours: number; target_grade: string
}
interface Assignment { id: string; title: string; description?: string; due_date: string; estimated_hours?: number; importance: string; status: string }
interface Exam { id: string; title: string; exam_date: string; weight?: number; status: string; score?: number; preparation_hours?: number }
interface Document { id: string; name: string; status: string; file_type: string; file_size: number; page_count: number; summary: string | null; created_at: string }

interface Props {
  course: Course
  userId: string
  initialDocuments: Document[]
  initialAssignments: Assignment[]
  initialExams: Exam[]
}

export default function CourseDetailClient({ course: initialCourse, userId, initialDocuments, initialAssignments, initialExams }: Props) {
  const [course, setCourse] = useState(initialCourse)
  const [assignments, setAssignments] = useState(initialAssignments)
  const [exams, setExams] = useState(initialExams)
  const [docCount, setDocCount] = useState(initialDocuments.length)
  const [showEditCourse, setShowEditCourse] = useState(false)
  const [showCourseMenu, setShowCourseMenu] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState<{ type: 'course' | 'exam' | 'assignment'; id?: string; name: string } | null>(null)
  const [deleteLoading, setDeleteLoading] = useState(false)
  const [updatingAssignmentId, setUpdatingAssignmentId] = useState<string | null>(null)
  const [editingExam, setEditingExam] = useState<Exam | null>(null)
  const [editExamForm, setEditExamForm] = useState({ title: '', exam_date: '', weight: '', preparation_hours: '' })
  const [savingExam, setSavingExam] = useState(false)
  const [scoringExamId, setScoringExamId] = useState<string | null>(null)
  const [scoreInput, setScoreInput] = useState('')
  const [savingScore, setSavingScore] = useState(false)
  const router = useRouter()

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

  async function deleteCourse() {
    setDeleteLoading(true)
    try {
      const res = await fetch(`/api/courses/${course.id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error()
      toast.success('Course deleted')
      router.push('/courses')
    } catch {
      toast.error('Failed to delete course')
    }
    setDeleteLoading(false)
    setConfirmDelete(null)
  }

  async function archiveCourse() {
    try {
      const res = await fetch(`/api/courses/${course.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_active: false }),
      })
      if (!res.ok) throw new Error()
      haptic('medium')
      toast.success('Course archived')
      router.push('/courses')
    } catch {
      toast.error('Failed to archive course')
    }
  }

  async function refreshCourse() {
    const supabase = createClient()
    const { data } = await supabase.from('courses').select('*').eq('id', course.id).single()
    if (data) setCourse(data)
  }

  async function deleteExam(id: string) {
    setDeletingId(id)
    setDeleteLoading(true)
    try {
      const res = await fetch(`/api/exams/${id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error()
      setExams(prev => prev.filter(e => e.id !== id))
      toast.success('Exam deleted')
    } catch {
      toast.error('Failed to delete exam')
    }
    setDeletingId(null)
    setDeleteLoading(false)
    setConfirmDelete(null)
  }

  async function deleteAssignment(id: string) {
    setDeletingId(id)
    setDeleteLoading(true)
    try {
      const res = await fetch(`/api/assignments/${id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error()
      setAssignments(prev => prev.filter(a => a.id !== id))
      toast.success('Assignment deleted')
    } catch {
      toast.error('Failed to delete assignment')
    }
    setDeletingId(null)
    setDeleteLoading(false)
    setConfirmDelete(null)
  }

  function handleConfirmDelete() {
    if (!confirmDelete) return
    haptic('heavy')
    if (confirmDelete.type === 'course') deleteCourse()
    else if (confirmDelete.type === 'exam' && confirmDelete.id) deleteExam(confirmDelete.id)
    else if (confirmDelete.type === 'assignment' && confirmDelete.id) deleteAssignment(confirmDelete.id)
  }

  async function updateAssignmentStatus(id: string, status: string) {
    if (updatingAssignmentId) return
    haptic('medium')
    setUpdatingAssignmentId(id)
    try {
      const supabase = createClient()
      const { error } = await supabase.from('assignments').update({ status }).eq('id', id)
      if (error) return
      setAssignments(prev => prev.map(a => a.id === id ? { ...a, status } : a))
    } catch { /* silent — optimistic update skipped on error */ }
    setUpdatingAssignmentId(null)
  }

  async function saveScore(examId: string) {
    const score = parseFloat(scoreInput)
    if (isNaN(score) || score < 0 || score > 100) {
      toast.error('Score must be between 0 and 100')
      return
    }
    setSavingScore(true)
    try {
      const res = await fetch(`/api/exams/${examId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ score, status: 'completed' }),
      })
      if (!res.ok) throw new Error()
      haptic('medium')
      toast.success('Score saved!')
      setScoringExamId(null)
      setScoreInput('')
      refreshExams()
    } catch {
      toast.error('Failed to save score')
    } finally {
      setSavingScore(false)
    }
  }

  function startEditExam(exam: Exam) {
    setEditingExam(exam)
    setEditExamForm({
      title: exam.title,
      exam_date: exam.exam_date ? exam.exam_date.split('T')[0] : '',
      weight: exam.weight?.toString() || '',
      preparation_hours: exam.preparation_hours?.toString() || '',
    })
  }

  async function saveExam(e: React.FormEvent) {
    e.preventDefault()
    if (!editingExam) return
    if (!editExamForm.title || !editExamForm.exam_date) {
      toast.error('Title and date are required')
      return
    }
    setSavingExam(true)
    try {
      const res = await fetch(`/api/exams/${editingExam.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: editExamForm.title,
          exam_date: editExamForm.exam_date,
          weight: editExamForm.weight ? parseInt(editExamForm.weight) : undefined,
          preparation_hours: editExamForm.preparation_hours ? parseFloat(editExamForm.preparation_hours) : undefined,
        }),
      })
      if (!res.ok) throw new Error()
      toast.success('Exam updated')
      setEditingExam(null)
      refreshExams()
    } catch {
      toast.error('Failed to update exam')
    } finally {
      setSavingExam(false)
    }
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
            <div className="relative ml-auto">
              <button
                onClick={() => setShowCourseMenu(v => !v)}
                className="w-9 h-9 rounded-lg flex items-center justify-center transition-colors hover:bg-white/5"
                style={{ color: 'var(--fg-dim)' }}
                aria-label="Course options"
              >
                <MoreVertical size={16} />
              </button>
              {showCourseMenu && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setShowCourseMenu(false)} onKeyDown={e => { if (e.key === 'Escape') setShowCourseMenu(false) }} tabIndex={-1} ref={(el: HTMLDivElement | null) => el?.focus()} />
                  <div className="absolute right-0 top-full mt-1 w-40 rounded-xl border p-1 z-50 shadow-xl" style={{ background: 'var(--bg-card)', borderColor: 'var(--border)' }}>
                    <button
                      onClick={() => { setShowCourseMenu(false); setShowEditCourse(true) }}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors hover:bg-white/5"
                      style={{ color: 'var(--fg)' }}
                    >
                      <Pencil size={13} /> Edit Course
                    </button>
                    <button
                      onClick={() => { setShowCourseMenu(false); archiveCourse() }}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors hover:bg-white/5"
                      style={{ color: 'var(--fg-dim)' }}
                    >
                      <Archive size={13} /> Archive Course
                    </button>
                    <button
                      onClick={() => { setShowCourseMenu(false); setConfirmDelete({ type: 'course', name: course.name }) }}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-red-400 transition-colors hover:bg-red-500/10"
                    >
                      <Trash2 size={13} /> Delete Course
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
          <div className="flex items-center gap-3 mt-1.5 text-sm flex-wrap" style={{ color: 'var(--fg-dim)' }}>
            {course.professor && <span>Prof. {course.professor}</span>}
            <span className="flex items-center gap-1"><Clock size={12} />{course.weekly_hours}h/week</span>
            <span className="flex items-center gap-1"><BookOpen size={12} />{docCount} docs</span>
            <span>Target: {course.target_grade}</span>
          </div>
        </div>
      </div>

      <Tabs defaultValue="overview">
        <TabsList className="mb-5 overflow-x-auto scrollbar-hide flex-nowrap whitespace-nowrap">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="materials">Materials ({docCount})</TabsTrigger>
          <TabsTrigger value="assignments">Assignments ({assignments.length})</TabsTrigger>
          <TabsTrigger value="ai"><Brain size={13} className="mr-1" />AI Tutor</TabsTrigger>
        </TabsList>

        {/* OVERVIEW TAB */}
        <TabsContent value="overview">
          <div className="grid md:grid-cols-2 gap-4">
            {/* Exams */}
            <div className="rounded-xl p-5" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <h3 className="font-semibold" style={{ color: 'var(--fg)' }}>Exams</h3>
                <QuickAddForm courseId={course.id} type="exam" onSuccess={refreshExams} />
              </div>
              {exams.length === 0 ? (
                <p className="text-sm" style={{ color: 'var(--fg-dim)' }}>No exams yet — add your first exam above.</p>
              ) : (
                <div className="space-y-2">
                  {exams.map(exam => {
                    const days = daysUntil(exam.exam_date)
                    if (editingExam?.id === exam.id) {
                      return (
                        <form key={exam.id} onSubmit={saveExam} className="rounded-lg p-4 space-y-3" style={{ background: 'var(--bg-surface)', border: '1px solid var(--accent, #6366f1)' }}>
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--fg-dim)' }}>Edit Exam</span>
                            <button type="button" onClick={() => setEditingExam(null)} className="hover:opacity-80 transition-opacity" style={{ color: 'var(--fg-dim)' }}>
                              <X size={14} />
                            </button>
                          </div>
                          <Input
                            value={editExamForm.title}
                            onChange={e => setEditExamForm(f => ({ ...f, title: e.target.value }))}
                            placeholder="Exam title"
                            required
                          />
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="block text-xs mb-1" style={{ color: 'var(--fg-dim)' }}>Exam date</label>
                              <Input
                                type="date"
                                value={editExamForm.exam_date}
                                onChange={e => setEditExamForm(f => ({ ...f, exam_date: e.target.value }))}
                                required
                              />
                            </div>
                            <div>
                              <label className="block text-xs mb-1" style={{ color: 'var(--fg-dim)' }}>Prep hours</label>
                              <Input
                                type="number"
                                value={editExamForm.preparation_hours}
                                onChange={e => setEditExamForm(f => ({ ...f, preparation_hours: e.target.value }))}
                                min="0.5"
                                max="100"
                                step="0.5"
                              />
                            </div>
                          </div>
                          <div>
                            <label className="block text-xs mb-1" style={{ color: 'var(--fg-dim)' }}>Weight (% of grade)</label>
                            <Input
                              type="number"
                              value={editExamForm.weight}
                              onChange={e => setEditExamForm(f => ({ ...f, weight: e.target.value }))}
                              min="1"
                              max="100"
                            />
                          </div>
                          <div className="flex gap-2 pt-1">
                            <Button type="submit" disabled={savingExam} size="sm" className="flex-1">
                              {savingExam ? 'Saving...' : 'Save Changes'}
                            </Button>
                            <Button type="button" variant="outline" size="sm" onClick={() => setEditingExam(null)}>Cancel</Button>
                          </div>
                        </form>
                      )
                    }
                    return (
                      <div key={exam.id} className="rounded-lg group" style={{ background: 'var(--bg-surface)' }}>
                        <div className="flex items-center justify-between p-3">
                        <div>
                          <div className="text-sm font-medium" style={{ color: 'var(--fg)' }}>
                            {exam.title}
                            {exam.score != null && (
                              <span className="ml-2 text-xs font-bold text-emerald-400">{exam.score}%</span>
                            )}
                          </div>
                          <div className="text-xs" style={{ color: 'var(--fg-dim)' }}>{formatDate(exam.exam_date)} · {exam.weight}% of grade</div>
                        </div>
                        <div className="flex items-center gap-2">
                          {days <= 0 && exam.score == null && (
                            <button
                              onClick={() => { setScoringExamId(exam.id); setScoreInput('') }}
                              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-amber-400 bg-amber-500/10 hover:bg-amber-500/15 transition-colors"
                              title="Add score"
                            >
                              <Trophy size={12} /> Score
                            </button>
                          )}
                          <Badge variant={days <= 3 ? 'danger' : days <= 7 ? 'warning' : 'default'}>
                            {days < 0 ? 'Past' : days === 0 ? 'Today' : `${days}d`}
                          </Badge>
                          <button
                            onClick={() => startEditExam(exam)}
                            className="w-10 h-10 rounded-lg flex items-center justify-center text-zinc-500 hover:text-indigo-400 hover:bg-indigo-500/10 transition-colors sm:opacity-0 sm:group-hover:opacity-100"
                            title="Edit exam"
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            onClick={() => setConfirmDelete({ type: 'exam', id: exam.id, name: exam.title })}
                            disabled={deletingId === exam.id}
                            className="w-10 h-10 rounded-lg flex items-center justify-center text-zinc-500 hover:text-red-400 hover:bg-red-500/10 transition-colors sm:opacity-0 sm:group-hover:opacity-100"
                            title="Delete exam"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                        </div>
                        {/* Inline score input */}
                        {scoringExamId === exam.id && (
                          <div className="flex items-center gap-2 px-3 pb-3">
                            <Input
                              type="number"
                              value={scoreInput}
                              onChange={e => setScoreInput(e.target.value)}
                              placeholder="Score (0-100)"
                              min="0"
                              max="100"
                              className="flex-1"
                              autoFocus
                              onKeyDown={e => { if (e.key === 'Enter') saveScore(exam.id); if (e.key === 'Escape') setScoringExamId(null) }}
                            />
                            <Button size="sm" onClick={() => saveScore(exam.id)} disabled={savingScore}>
                              {savingScore ? 'Saving...' : 'Save'}
                            </Button>
                            <button onClick={() => setScoringExamId(null)} className="text-zinc-500 hover:text-zinc-300 p-1">
                              <X size={14} />
                            </button>
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

            {/* Assignments summary */}
            <div className="rounded-xl p-5" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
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
                      <SwipeableRow key={a.id} onDelete={() => setConfirmDelete({ type: 'assignment', id: a.id, name: a.title })}>
                        <div className="flex items-center gap-2 p-3 rounded-lg group" style={{ background: 'var(--bg-surface)' }}>
                          <button
                            onClick={() => updateAssignmentStatus(a.id, 'submitted')}
                            disabled={updatingAssignmentId === a.id}
                            className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 transition-colors active:scale-90 disabled:opacity-50 disabled:pointer-events-none hover:bg-emerald-500/10"
                            title="Mark complete"
                          >
                            <div className="w-4 h-4 rounded-full border-2" style={{ borderColor: 'var(--border)' }} />
                          </button>
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-medium" style={{ color: 'var(--fg)' }}>{a.title}</div>
                            <div className="text-xs" style={{ color: 'var(--fg-dim)' }}>{formatDate(a.due_date)}</div>
                          </div>
                          <Badge variant={days <= 2 ? 'danger' : days <= 5 ? 'warning' : 'default'}>
                            {days < 0 ? 'Overdue' : days === 0 ? 'Today' : `${days}d`}
                          </Badge>
                          <button
                            onClick={() => setConfirmDelete({ type: 'assignment', id: a.id, name: a.title })}
                            disabled={deletingId === a.id}
                            className="w-10 h-10 rounded-lg flex items-center justify-center text-zinc-500 hover:text-red-400 hover:bg-red-500/10 transition-colors sm:opacity-0 sm:group-hover:opacity-100"
                            title="Delete assignment"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </SwipeableRow>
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
          <CourseKnowledgeBase courseId={course.id} userId={userId} initialDocuments={initialDocuments} onCountChange={setDocCount} />
        </TabsContent>

        {/* ASSIGNMENTS TAB */}
        <TabsContent value="assignments">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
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
                  <SwipeableRow key={a.id} onDelete={() => setConfirmDelete({ type: 'assignment', id: a.id, name: a.title })}>
                    <div className="flex items-center gap-3 p-4 rounded-xl" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
                      <button
                        onClick={() => updateAssignmentStatus(a.id, a.status === 'submitted' ? 'not_started' : 'submitted')}
                        disabled={updatingAssignmentId === a.id}
                        className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 transition-colors hover:bg-emerald-500/10 active:scale-90 disabled:opacity-50 disabled:pointer-events-none"
                        title={a.status === 'submitted' ? 'Mark incomplete' : 'Mark complete'}
                      >
                        <div className={`w-5 h-5 rounded-full border-2 transition-colors ${
                          a.status === 'submitted' ? 'bg-emerald-500 border-emerald-500' : 'border-zinc-500 hover:border-emerald-400'
                        }`} />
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
                        <button
                          onClick={() => setConfirmDelete({ type: 'assignment', id: a.id, name: a.title })}
                          disabled={deletingId === a.id}
                          className="w-10 h-10 rounded-lg flex items-center justify-center text-zinc-500 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                          title="Delete assignment"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  </SwipeableRow>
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

      <CourseForm
        open={showEditCourse}
        onClose={() => setShowEditCourse(false)}
        onSuccess={() => { refreshCourse(); setShowEditCourse(false) }}
        userId={userId}
        editCourse={course}
      />

      <ConfirmDialog
        open={!!confirmDelete}
        onClose={() => { setConfirmDelete(null); setDeleteLoading(false) }}
        onConfirm={handleConfirmDelete}
        title={confirmDelete ? `Delete ${confirmDelete.name}?` : ''}
        description={
          confirmDelete?.type === 'course'
            ? 'This will also remove all its exams and assignments. This cannot be undone.'
            : 'This cannot be undone.'
        }
        confirmLabel="Delete"
        loading={deleteLoading}
      />
    </div>
  )
}
