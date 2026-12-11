import type { Metadata } from 'next'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { redirect, notFound } from 'next/navigation'
import CourseDetailClient from './CourseDetailClient'

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const supabase = createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { title: 'Course' }
  const { data: course } = await supabase.from('courses').select('name').eq('id', params.id).eq('user_id', user.id).single()
  return { title: course?.name || 'Course' }
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export default async function CourseDetailPage({ params }: { params: { id: string } }) {
  if (!UUID_RE.test(params.id)) notFound()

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
