import type { Metadata } from 'next'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import CoursesClient from './CoursesClient'

export const metadata: Metadata = { title: 'Courses' }

export default async function CoursesPage() {
  const supabase = createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const [coursesRes, docsRes, assignmentsRes] = await Promise.all([
    supabase.from('courses').select('*').eq('user_id', user.id).eq('is_active', true).order('created_at', { ascending: false }),
    supabase.from('documents').select('id, course_id').eq('user_id', user.id),
    supabase.from('assignments').select('id, course_id').eq('user_id', user.id).neq('status', 'submitted'),
  ])

  const courses = coursesRes.data || []
  const docs = docsRes.data || []
  const assignments = assignmentsRes.data || []

  // Build count maps
  const docCounts: Record<string, number> = {}
  const assignCounts: Record<string, number> = {}
  docs.forEach(d => { docCounts[d.course_id] = (docCounts[d.course_id] || 0) + 1 })
  assignments.forEach(a => { assignCounts[a.course_id] = (assignCounts[a.course_id] || 0) + 1 })

  return <CoursesClient userId={user.id} initialCourses={courses} docCounts={docCounts} assignCounts={assignCounts} />
}
