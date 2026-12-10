import { createServerSupabaseClient } from '@/lib/supabase/server'
import { redirect, notFound } from 'next/navigation'
import CourseDetailClient from './CourseDetailClient'

export default async function CourseDetailPage({ params }: { params: { id: string } }) {
  const supabase = createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  let courseRes, documentsRes, assignmentsRes, examsRes
  try {
    ;[courseRes, documentsRes, assignmentsRes, examsRes] = await Promise.all([
      supabase.from('courses').select('*').eq('id', params.id).eq('user_id', user.id).single(),
      supabase.from('documents').select('*').eq('course_id', params.id).eq('user_id', user.id).order('created_at', { ascending: false }),
      supabase.from('assignments').select('*').eq('course_id', params.id).eq('user_id', user.id).order('due_date'),
      supabase.from('exams').select('*').eq('course_id', params.id).eq('user_id', user.id).order('exam_date'),
    ])
  } catch {
    notFound()
  }

  if (courseRes?.error || !courseRes?.data) notFound()

  return (
    <CourseDetailClient
      course={courseRes.data}
      userId={user.id}
      initialDocuments={documentsRes?.data || []}
      initialAssignments={assignmentsRes?.data || []}
      initialExams={examsRes?.data || []}
    />
  )
}
