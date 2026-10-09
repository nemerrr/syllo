import { createServerSupabaseClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export const runtime = 'edge'

export async function GET(req: Request) {
  const supabase = createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const courseId = searchParams.get('courseId')

  let query = supabase
    .from('exams')
    .select('*, courses(name, color, code)')
    .eq('user_id', user.id)
    .order('exam_date')

  if (courseId) query = query.eq('course_id', courseId)

  const { data, error } = await query
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

export async function POST(req: Request) {
  const supabase = createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  let body: Record<string, unknown>
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 })
  }

  // Whitelist allowed fields — never spread raw body into DB
  const { course_id, title, exam_date, weight, status, preparation_hours } = body

  if (!course_id || !title || !exam_date) {
    return NextResponse.json({ error: 'course_id, title, and exam_date are required' }, { status: 400 })
  }

  // Verify the course belongs to this user
  const { data: course } = await supabase
    .from('courses')
    .select('id')
    .eq('id', course_id)
    .eq('user_id', user.id)
    .single()

  if (!course) return NextResponse.json({ error: 'Course not found' }, { status: 404 })

  const { data, error } = await supabase
    .from('exams')
    .insert({
      user_id: user.id,
      course_id,
      title: String(title).slice(0, 500),
      exam_date,
      weight: weight !== undefined ? Math.min(100, Math.max(0, Number(weight))) : null,
      status: ['upcoming', 'completed'].includes(status as string) ? status as string : 'upcoming',
      preparation_hours: preparation_hours ? Number(preparation_hours) : null,
    })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}
