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
    .from('assignments')
    .select('*, courses(name, color, code)')
    .eq('user_id', user.id)
    .order('due_date')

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
  const { course_id, title, description, due_date, estimated_hours, importance, status } = body

  if (!course_id || !title || !due_date) {
    return NextResponse.json({ error: 'course_id, title, and due_date are required' }, { status: 400 })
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
    .from('assignments')
    .insert({
      user_id: user.id,
      course_id,
      title: String(title).slice(0, 500),
      description: description ? String(description).slice(0, 2000) : null,
      due_date,
      estimated_hours: estimated_hours ? Number(estimated_hours) : null,
      importance: ['low', 'medium', 'high', 'critical'].includes(importance as string) ? importance as string : 'medium',
      status: ['not_started', 'in_progress', 'submitted'].includes(status as string) ? status as string : 'not_started',
    })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}
