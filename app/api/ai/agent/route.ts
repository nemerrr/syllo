import { NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { runAcademicAgent } from '@/agents/academic-agent'

export async function POST() {
  try {
    const supabase = createServerSupabaseClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const [profileRes, coursesRes, assignmentsRes, examsRes, sessionsRes] = await Promise.all([
      supabase.from('student_profiles').select('*').eq('user_id', user.id).single(),
      supabase.from('courses').select('*').eq('user_id', user.id).eq('is_active', true),
      supabase.from('assignments').select('*, courses(name)').eq('user_id', user.id).neq('status', 'submitted'),
      supabase.from('exams').select('*, courses(name)').eq('user_id', user.id).eq('status', 'upcoming'),
      supabase.from('study_sessions').select('*').eq('user_id', user.id).eq('status', 'planned').gte('scheduled_start', new Date().toISOString()),
    ])

    const result = await runAcademicAgent({
      profile: profileRes.data,
      courses: coursesRes.data || [],
      assignments: assignmentsRes.data || [],
      exams: examsRes.data || [],
      sessions: sessionsRes.data || [],
    })

    return NextResponse.json(result)
  } catch (e) {
    console.error('Agent error:', e)
    return NextResponse.json({ error: 'Agent failed' }, { status: 500 })
  }
}
