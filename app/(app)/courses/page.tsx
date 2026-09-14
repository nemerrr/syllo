'use client'

import { useState, useEffect } from 'react'
import CourseCard from '@/components/courses/CourseCard'
import CourseForm from '@/components/courses/CourseForm'
import { Button } from '@/components/ui/button'
import { Plus, BookOpen } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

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

export default function CoursesPage() {
  const [courses, setCourses] = useState<Course[]>([])
  const [userId, setUserId] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      setUserId(user.id)
      const { data } = await supabase.from('courses').select('*').eq('user_id', user.id).eq('is_active', true).order('created_at', { ascending: false })
      setCourses(data || [])
      setLoading(false)
    }
    load()
  }, [])

  async function refreshCourses() {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const { data } = await supabase.from('courses').select('*').eq('user_id', user.id).eq('is_active', true).order('created_at', { ascending: false })
    setCourses(data || [])
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-zinc-100">Courses</h1>
          <p className="text-zinc-500 text-sm mt-1">{courses.length} active course{courses.length !== 1 ? 's' : ''}</p>
        </div>
        <Button onClick={() => setShowForm(true)} className="gap-2">
          <Plus size={16} />
          Add Course
        </Button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-52 bg-zinc-900 rounded-xl border border-zinc-800 animate-pulse" />
          ))}
        </div>
      ) : courses.length === 0 ? (
        <div className="text-center py-20">
          <div className="w-16 h-16 bg-zinc-900 rounded-2xl border border-zinc-800 flex items-center justify-center mx-auto mb-4">
            <BookOpen size={28} className="text-zinc-600" />
          </div>
          <h2 className="text-xl font-semibold text-zinc-300 mb-2">No courses yet</h2>
          <p className="text-zinc-500 text-sm mb-6">Add your first course to start organizing your studies.</p>
          <Button onClick={() => setShowForm(true)} className="gap-2">
            <Plus size={16} />
            Add Your First Course
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {courses.map(course => (
            <CourseCard key={course.id} course={course} />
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
  )
}
