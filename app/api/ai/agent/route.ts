import { createServerSupabaseClient, createServiceClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { prioritizeItems } from '@/services/planner/priority'
import { daysUntil } from '@/lib/utils'
import { openaiProvider as claudeProvider } from '@/services/ai/openai'
import { CREDIT_COSTS, checkAndDeductCredits } from '@/lib/credits'
import { rateLimit, RATE_LIMITS } from '@/lib/ratelimit'

export const runtime = 'edge'

export async function POST() {
  try {
  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json({ error: 'AI service not configured' }, { status: 503 })
  }

  const supabase = createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  if (!rateLimit(user.id, 'agent', RATE_LIMITS.agent)) {
    return NextResponse.json({ error: 'Too many requests. Please wait a moment.' }, { status: 429 })
  }

  const [profileRes, coursesRes, assignmentsRes, examsRes, sessionsRes] = await Promise.all([
    supabase.from('student_profiles').select('*').eq('user_id', user.id).single(),
    supabase.from('courses').select('*').eq('user_id', user.id).eq('is_active', true),
    supabase.from('assignments').select('*, courses(name)').eq('user_id', user.id).neq('status', 'submitted').order('due_date').limit(10),
    supabase.from('exams').select('*, courses(name)').eq('user_id', user.id).eq('status', 'upcoming').order('exam_date').limit(10),
    supabase.from('study_sessions').select('*').eq('user_id', user.id).eq('status', 'missed').limit(5),
  ])

  const plan = profileRes.data?.plan || 'free'
  const creditResult = await checkAndDeductCredits(createServiceClient(), user.id, plan, CREDIT_COSTS.agent)
  if (!creditResult.allowed) {
    return NextResponse.json({ error: 'daily_limit', used: creditResult.used, limit: creditResult.limit, plan }, { status: 429 })
  }

  const courses = coursesRes.data || []
  // Filter out past-dated items so the agent only considers current/future deadlines
  const assignments = (assignmentsRes.data || []).filter((a: { due_date: string }) => daysUntil(a.due_date) >= 0)
  const exams = (examsRes.data || []).filter((e: { exam_date: string }) => daysUntil(e.exam_date) >= 0)

  if (courses.length === 0) {
    return NextResponse.json({
      recommendation: null,
      message: 'Add your courses first to get personalized recommendations.',
    })
  }

  // Build prioritizable items
  const items = [
    ...exams.map((e: { id: string; title: string; courses: unknown; exam_date: string; preparation_hours: number; weight: number }) => ({
      id: e.id,
      title: `${(e.courses as { name: string } | null)?.name} Exam: ${e.title}`,
      course: (e.courses as { name: string } | null)?.name || '',
      type: 'exam' as const,
      dueDate: e.exam_date,
      estimatedHours: e.preparation_hours || 10,
      importance: 90,
      difficulty: 70,
      progress: 0,
      weight: e.weight || 30,
    })),
    ...assignments.map((a: { id: string; title: string; courses: unknown; due_date: string; estimated_hours: number; importance: string; status: string }) => ({
      id: a.id,
      title: a.title,
      course: (a.courses as { name: string } | null)?.name || '',
      type: 'assignment' as const,
      dueDate: a.due_date,
      estimatedHours: a.estimated_hours || 2,
      importance: a.importance === 'critical' ? 90 : a.importance === 'high' ? 75 : a.importance === 'medium' ? 55 : 35,
      difficulty: 50,
      progress: a.status === 'in_progress' ? 40 : a.status === 'ready' ? 80 : 0,
      weight: 0,
    })),
  ]

  const prioritized = prioritizeItems(items)
  const top = prioritized[0]

  if (!top) {
    return NextResponse.json({
      recommendation: null,
      message: "You're all caught up! No urgent tasks right now.",
    })
  }

  // Build student state for Claude
  const studentState = `
Student: ${profileRes.data?.full_name || 'Student'}
Courses: ${courses.map((c: { name: string }) => c.name).join(', ')}
Upcoming exams: ${exams.map((e: { courses: unknown; exam_date: string }) => `${(e.courses as { name: string } | null)?.name} exam in ${daysUntil(e.exam_date)} days`).join(', ') || 'none'}
Pending assignments: ${assignments.length}
Missed sessions: ${sessionsRes.data?.length || 0}
`

  const tasksText = prioritized.slice(0, 5).map(item =>
    `${item.title} — Priority: ${item.priorityScore}/100, Due in ${item.daysLeft} days, Urgency: ${item.urgency}`
  ).join('\n')

  let aiReason = ''
  try {
    aiReason = await claudeProvider.prioritizeTasks(tasksText, studentState)
  } catch {
    aiReason = `Your ${top.type === 'exam' ? 'exam' : 'assignment'} is due in ${top.daysLeft} days and requires immediate attention.`
  }

  return NextResponse.json({
    recommendation: {
      title: top.title,
      course: top.course,
      type: top.type,
      priorityScore: top.priorityScore,
      daysLeft: top.daysLeft,
      estimatedMinutes: Math.round(Math.min(top.estimatedHours * 60, 90)),
      breakdown: top.breakdown,
      label: top.label,
    },
    reason: aiReason,
    allPriorities: prioritized.slice(0, 5).map(p => ({
      title: p.title,
      course: p.course,
      priorityScore: p.priorityScore,
      daysLeft: p.daysLeft,
      label: p.label,
    })),
  })
  } catch (err) {
    console.error('Agent route error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
