import { createServerSupabaseClient, createServiceClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { openaiProvider as claudeProvider } from '@/services/ai/openai'
import { daysUntil } from '@/lib/utils'
import { CREDIT_COSTS, checkAndDeductCredits } from '@/lib/credits'
import { rateLimit, RATE_LIMITS } from '@/lib/ratelimit'

export const runtime = 'edge'

export async function POST(req: Request) {
  try {
  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json({ error: 'AI service not configured' }, { status: 503 })
  }

  const supabase = createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  if (!rateLimit(user.id, 'panic', RATE_LIMITS.panic)) {
    return NextResponse.json({ error: 'Too many requests. Please wait a moment.' }, { status: 429 })
  }

  let situation: string, availableHours: number, localTime: string | undefined
  try {
    const body = await req.json()
    situation = body.situation
    availableHours = body.availableHours
    localTime = body.localTime
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 })
  }

  const cost = CREDIT_COSTS.panic

  const [profileRes, coursesRes, assignmentsRes, examsRes] = await Promise.all([
    supabase.from('student_profiles').select('*').eq('user_id', user.id).single(),
    supabase.from('courses').select('name').eq('user_id', user.id).eq('is_active', true),
    supabase.from('assignments').select('*, courses(name)').eq('user_id', user.id).neq('status', 'submitted').order('due_date').limit(10),
    supabase.from('exams').select('*, courses(name)').eq('user_id', user.id).eq('status', 'upcoming').order('exam_date').limit(10),
  ])

  const plan = profileRes.data?.plan || 'free'

  // Atomic credit check + deduction (prevents race conditions)
  const creditResult = await checkAndDeductCredits(createServiceClient(), user.id, plan, cost)
  if (!creditResult.allowed) {
    return NextResponse.json({ error: 'daily_limit', used: creditResult.used, limit: creditResult.limit, plan }, { status: 429 })
  }

  // Filter out past-dated items so panic mode only considers current/future deadlines
  const assignments = (assignmentsRes.data || []).filter((a: { due_date: string }) => daysUntil(a.due_date) >= 0)
  const exams = (examsRes.data || []).filter((e: { exam_date: string }) => daysUntil(e.exam_date) >= 0)

  const totalWorkHours = assignments.reduce((sum: number, a: { estimated_hours?: number }) => sum + (Number(a.estimated_hours) || 2), 0) +
    exams.reduce((sum: number, e: { preparation_hours?: number }) => sum + (Number(e.preparation_hours) || 8), 0)

  const studentState = `
Student: ${profileRes.data?.full_name || 'Student'}
Current local time: ${localTime || new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })}
Available hours tonight: ${availableHours || 4}
Total estimated work hours: ${totalWorkHours}
Courses: ${coursesRes.data?.map((c: { name: string }) => c.name).join(', ')}
Exams: ${exams.map((e: { courses: unknown; exam_date: string }) => `${(e.courses as { name: string } | null)?.name} in ${daysUntil(e.exam_date)} days`).join(', ') || 'none'}
Assignments: ${assignments.map((a: { title: string; due_date: string; estimated_hours?: number }) => `${a.title} due in ${daysUntil(a.due_date)} days (${a.estimated_hours}h estimated)`).join(', ') || 'none'}
IMPORTANT: Schedule must start from the current local time or later. Never schedule anything before ${localTime || 'now'}.
`

  try {
    const result = await claudeProvider.panicMode(situation, studentState)
    return NextResponse.json(result)
  } catch (err) {
    console.error('Panic mode error:', err)
    return NextResponse.json({ error: 'Failed to generate panic plan' }, { status: 500 })
  }
  } catch (err) {
    console.error('Panic route error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
