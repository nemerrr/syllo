import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { claudeProvider } from '@/services/ai/claude'

export async function POST(request: NextRequest) {
  try {
    const supabase = createServerSupabaseClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { situation } = await request.json()

    const [profileRes, coursesRes, assignmentsRes, examsRes] = await Promise.all([
      supabase.from('student_profiles').select('*').eq('user_id', user.id).single(),
      supabase.from('courses').select('*').eq('user_id', user.id).eq('is_active', true),
      supabase.from('assignments').select('*, courses(name)').eq('user_id', user.id).neq('status', 'submitted'),
      supabase.from('exams').select('*, courses(name)').eq('user_id', user.id).eq('status', 'upcoming'),
    ])

    const profile = profileRes.data
    const courses = coursesRes.data || []
    const assignments = assignmentsRes.data || []
    const exams = examsRes.data || []

    const now = new Date()
    const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000)

    const situationText = `
Student is in PANIC MODE. Situation: "${situation}"
Current time: ${now.toLocaleString()}

URGENT items (due in next 48h):
${[
  ...assignments.filter(a => new Date(a.due_date) <= tomorrow)
    .map(a => `- ASSIGNMENT: "${a.title}" (${(a.courses as { name: string } | undefined)?.name}) due ${a.due_date}, ~${a.estimated_hours}h`),
  ...exams.filter(e => new Date(e.exam_date) <= tomorrow)
    .map(e => `- EXAM: "${e.title}" (${(e.courses as { name: string } | undefined)?.name}) at ${e.exam_date}, weight: ${e.weight}%`)
].join('\n') || 'None immediately due'}

ALL PENDING:
${[
  ...assignments.map(a => `- "${a.title}" due ${a.due_date} (${a.estimated_hours}h)`),
  ...exams.map(e => `- EXAM: "${e.title}" at ${e.exam_date} (${e.preparation_hours}h prep)`)
].join('\n') || 'Nothing found'}
`

    const studentState = `
Name: ${profile?.full_name || 'Student'}
Major: ${profile?.major || 'Unknown'}
Available hours per day: ${profile?.study_preferences?.daily_hours || 4}
Active courses: ${courses.length}
`

    const plan = await claudeProvider.panicMode(situationText, studentState)
    return NextResponse.json(plan)
  } catch (e) {
    console.error('Panic mode error:', e)
    return NextResponse.json({
      assessment: 'Could not analyze situation. Please check your API keys.',
      availableHours: 8,
      workloadHours: 0,
      canFinishEverything: false,
      priorities: [],
      droppedItems: [],
      emergencySchedule: [],
      recoveryMessage: 'Take a breath. Start with the most critical deadline first.'
    })
  }
}
