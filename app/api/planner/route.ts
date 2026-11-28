import { NextResponse } from 'next/server'
import { createServerSupabaseClient, createServiceClient } from '@/lib/supabase/server'
import { generateStudyPlan } from '@/agents/planner-agent'
import { CREDIT_COSTS, checkAndDeductCredits } from '@/lib/credits'

export const runtime = 'edge'

export async function GET() {
  try {
    const supabase = createServerSupabaseClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const today = new Date().toISOString().split('T')[0]
    const { data } = await supabase
      .from('study_sessions')
      .select('*, courses(name, color)')
      .eq('user_id', user.id)
      .gte('scheduled_start', today)
      .order('scheduled_start')

    return NextResponse.json(data || [])
  } catch {
    return NextResponse.json({ error: 'Failed to fetch plan' }, { status: 500 })
  }
}

export async function POST() {
  try {
    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json({ error: 'AI service not configured' }, { status: 503 })
    }

    const supabase = createServerSupabaseClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const [profileRes, coursesRes, assignmentsRes, examsRes] = await Promise.all([
      supabase.from('student_profiles').select('*').eq('user_id', user.id).single(),
      supabase.from('courses').select('*').eq('user_id', user.id).eq('is_active', true),
      supabase.from('assignments').select('*').eq('user_id', user.id).neq('status', 'submitted'),
      supabase.from('exams').select('*').eq('user_id', user.id).eq('status', 'upcoming'),
    ])

    const profile = profileRes.data
    const plan = profile?.plan || 'free'
    const creditResult = await checkAndDeductCredits(createServiceClient(), user.id, plan, CREDIT_COSTS.planner)
    if (!creditResult.allowed) {
      return NextResponse.json({ error: 'daily_limit', used: creditResult.used, limit: creditResult.limit, plan }, { status: 429 })
    }

    const courses = coursesRes.data || []
    const assignments = assignmentsRes.data || []
    const exams = examsRes.data || []

    const result = await generateStudyPlan({
      courses,
      assignments,
      exams,
      dailyHours: profile?.study_preferences?.daily_hours || 4,
      sessionLength: profile?.study_preferences?.session_length || 45,
    })

    return NextResponse.json(result)
  } catch (e) {
    console.error('Planner error:', e)
    return NextResponse.json({ error: 'Failed to generate plan' }, { status: 500 })
  }
}
