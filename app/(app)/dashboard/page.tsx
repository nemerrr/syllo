import type { Metadata } from 'next'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import DashboardClient from './DashboardClient'

export const metadata: Metadata = { title: 'Dashboard' }

export default async function DashboardPage() {
  const supabase = createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  // Check onboarding — only redirect truly new users (no profile or empty profile with no courses)
  const [{ data: onboardingCheck }, { count: courseCount }] = await Promise.all([
    supabase.from('student_profiles').select('onboarding_completed, full_name').eq('user_id', user.id).single(),
    supabase.from('courses').select('id', { count: 'exact', head: true }).eq('user_id', user.id),
  ])
  // Redirect to onboarding only if: no profile exists, OR profile has no name AND no courses AND not marked complete
  if (!onboardingCheck || (!onboardingCheck.onboarding_completed && !onboardingCheck.full_name && (courseCount ?? 0) === 0)) {
    redirect('/onboarding')
  }

  try {
    const [profileRes, coursesRes, assignmentsRes, examsRes, sessionsRes] = await Promise.all([
      supabase.from('student_profiles').select('full_name, university, major').eq('user_id', user.id).single(),
      supabase.from('courses').select('id, name, code, color, icon, difficulty, weekly_hours').eq('user_id', user.id).eq('is_active', true),
      supabase.from('assignments').select('*, courses(name, color)').eq('user_id', user.id).neq('status', 'submitted').order('due_date'),
      supabase.from('exams').select('*, courses(name, color)').eq('user_id', user.id).eq('status', 'upcoming').order('exam_date'),
      supabase.from('study_sessions').select('*, courses(name, color)').eq('user_id', user.id).gte('scheduled_start', new Date().toISOString().split('T')[0]).order('scheduled_start').limit(8),
    ])

    return (
      <DashboardClient
        user={user}
        profile={profileRes.data}
        courses={coursesRes.data || []}
        assignments={assignmentsRes.data || []}
        exams={examsRes.data || []}
        sessions={sessionsRes.data || []}
      />
    )
  } catch (err) {
    console.error('Dashboard data fetch error:', err)
    return (
      <DashboardClient
        user={user}
        profile={null}
        courses={[]}
        assignments={[]}
        exams={[]}
        sessions={[]}
      />
    )
  }
}
