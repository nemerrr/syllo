'use client'

import { useState, useCallback } from 'react'
import CourseCard from '@/components/courses/CourseCard'
import CourseForm from '@/components/courses/CourseForm'
import { Button } from '@/components/ui/button'
import { Plus, BookOpen } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import PullToRefresh from '@/components/PullToRefresh'

interface Course {
  id: string
  name: string
  code?: string
  professor?: string
  color: string
  icon: string
  difficulty: string
  weekly_hours: number
  credits: number
  target_grade: string
  exam_dates?: Array<{ title: string; date: string; weight: number }>
}

interface Props {
  userId: string
  initialCourses: Course[]
  docCounts?: Record<string, number>
  assignCounts?: Record<string, number>
}

export default function CoursesClient({ userId, initialCourses, docCounts = {}, assignCounts = {} }: Props) {
  const [courses, setCourses] = useState<Course[]>(initialCourses)
  const [showForm, setShowForm] = useState(false)

  const refreshCourses = useCallback(async () => {
    const supabase = createClient()
    const { data } = await supabase
      .from('courses')
      .select('*')
      .eq('user_id', userId)
      .eq('is_active', true)
      .order('created_at', { ascending: false })
    setCourses(data || [])
  }, [userId])

  return (
    <PullToRefresh onRefresh={refreshCourses}>
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto">
      <div className="flex flex-wrap items-start justify-between gap-3 mb-8">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold" style={{ color: 'var(--fg)' }}>Courses</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--fg-dim)' }}>{courses.length} active course{courses.length !== 1 ? 's' : ''}</p>
        </div>
        <Button onClick={() => setShowForm(true)} className="gap-2 shrink-0 hidden sm:inline-flex">
          <Plus size={16} />
          Add Course
        </Button>
      </div>

      {/* Mobile FAB — bottom-right for thumb reach */}
      <button
        onClick={() => setShowForm(true)}
        className="sm:hidden fixed right-4 z-40 w-14 h-14 rounded-2xl flex items-center justify-center text-white shadow-lg active:scale-90 transition-all"
        style={{ background: 'linear-gradient(135deg,#6366f1,#4f46e5)', boxShadow: '0 4px 20px rgba(99,102,241,0.4)', bottom: 'calc(5.5rem + env(safe-area-inset-bottom, 0px))' }}
        aria-label="Add Course"
      >
        <Plus size={24} />
      </button>

      {courses.length === 0 ? (
        <div className="text-center py-20">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
            <BookOpen size={28} style={{ color: 'var(--fg-faint)' }} />
          </div>
          <h2 className="text-xl font-semibold mb-2" style={{ color: 'var(--fg)' }}>No courses yet</h2>
          <p className="text-sm mb-6" style={{ color: 'var(--fg-dim)' }}>Add your first course to start organizing your studies.</p>
          <Button onClick={() => setShowForm(true)} className="gap-2">
            <Plus size={16} />
            Add Your First Course
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {courses.map(course => (
            <CourseCard key={course.id} course={course} documentCount={docCounts[course.id] || 0} assignmentCount={assignCounts[course.id] || 0} />
          ))}
        </div>
      )}

      <CourseForm
        open={showForm}
        onClose={() => setShowForm(false)}
        onSuccess={refreshCourses}
        userId={userId}
      />
    </div>
    </PullToRefresh>
  )
}
