import { createServerSupabaseClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export const runtime = 'edge'

export async function GET(req: Request) {
  const supabase = createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const date = searchParams.get('date') || new Date().toISOString().split('T')[0]

  const { data, error } = await supabase
    .from('study_sessions')
    .select('*, courses(name, color, code)')
    .eq('user_id', user.id)
    .gte('scheduled_start', date)
    .order('scheduled_start')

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

  // Verify course belongs to user if course_id is provided
  if (body.course_id) {
    const { data: course } = await supabase
      .from('courses')
      .select('id')
      .eq('id', body.course_id)
      .eq('user_id', user.id)
      .single()
    if (!course) return NextResponse.json({ error: 'Course not found' }, { status: 404 })
  }

  const VALID_STATUSES = ['scheduled', 'in_progress', 'completed', 'cancelled']
  const { data, error } = await supabase
    .from('study_sessions')
    .insert({
      user_id: user.id,
      course_id: body.course_id,
      scheduled_start: body.scheduled_start,
      scheduled_end: body.scheduled_end || null,
      status: VALID_STATUSES.includes(body.status as string) ? body.status : 'scheduled',
      title: typeof body.title === 'string' ? body.title.slice(0, 500) : '',
      notes: typeof body.notes === 'string' ? body.notes.slice(0, 5000) : null,
    })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}
