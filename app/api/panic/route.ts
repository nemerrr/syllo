import { createServerSupabaseClient, createServiceClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { claudeProvider } from '@/services/ai/claude'
import { daysUntil } from '@/lib/utils'
import { getPlanLimit, CREDIT_COSTS } from '@/lib/credits'

export const runtime = 'edge'

export async function POST(req: Request) {
  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json({ error: 'AI service not configured' }, { status: 503 })
  }

  const supabase = createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  let situation: string, availableHours: number
  try {
    const body = await req.json()
    situation = body.situation
    availableHours = body.availableHours
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 })
  }

  const today = new Date().toISOString().split('T')[0]
  const cost = CREDIT_COSTS.revision // same cost as revision (3 credits)

  const [profileRes, creditsRes, coursesRes, assignmentsRes, examsRes] = await Promise.all([
    supabase.from('student_profiles').select('*').eq('user_id', user.id).single(),
    supabase.from('daily_credits').select('credits_used').eq('user_id', user.id).eq('date', today).single(),
    supabase.from('courses').select('name').eq('user_id', user.id).eq('is_active', true),
    supabase.from('assignments').select('*, courses(name)').eq('user_id', user.id).neq('status', 'submitted').order('due_date').limit(10),
    supabase.from('exams').select('*, courses(name)').eq('user_id', user.id).eq('status', 'upcoming').order('exam_date').limit(10),
  ])

  const plan = profileRes.data?.plan || 'free'
  const limit = getPlanLimit(plan)
  const used = creditsRes.data?.credits_used || 0

  if (used + cost > limit) {
    return NextResponse.json({ error: 'daily_limit', used, limit, plan }, { status: 429 })
  }

  // Deduct credits — fire and forget
  createServiceClient()
    .from('daily_credits')
    .upsert({ user_id: user.id, date: today, credits_used: (used || 0) + cost }, { onConflict: 'user_id,date' })
    .then(({ error }) => { if (error) console.error('Credit deduction failed:', error) })

  const assignments = assignmentsRes.data || []
  const exams = examsRes.data || []

  const totalWorkHours = assignments.reduce((sum: number, a: { estimated_hours?: number }) => sum + (Number(a.estimated_hours) || 2), 0) +
    exams.reduce((sum: number, e: { preparation_hours?: number }) => sum + (Number(e.preparation_hours) || 8), 0)

  const studentState = `
Student: ${profileRes.data?.full_name || 'Student'}
Available hours tonight: ${availableHours || 4}
Total estimated work hours: ${totalWorkHours}
Courses: ${coursesRes.data?.map((c: { name: string }) => c.name).join(', ')}
Exams: ${exams.map((e: { courses: unknown; exam_date: string }) => `${(e.courses as { name: string } | null)?.name} in ${daysUntil(e.exam_date)} days`).join(', ') || 'none'}
Assignments: ${assignments.map((a: { title: string; due_date: string; estimated_hours?: number }) => `${a.title} due in ${daysUntil(a.due_date)} days (${a.estimated_hours}h estimated)`).join(', ') || 'none'}
`

  const result = await claudeProvider.panicMode(situation, studentState)

  return NextResponse.json(result)
}
