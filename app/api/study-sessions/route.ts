import { createServerSupabaseClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export const runtime = 'edge'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export async function GET(req: Request) {
  const supabase = createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const date = searchParams.get('date') || new Date().toISOString().split('T')[0]

  try {
    const { data, error } = await supabase
      .from('study_sessions')
      .select('*, courses(name, color, code)')
      .eq('user_id', user.id)
      .gte('scheduled_start', date)
      .order('scheduled_start')

    if (error) {
      console.error('[study-sessions GET]', error)
      return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
    return NextResponse.json(data)
  } catch (err) {
    console.error('[study-sessions GET]', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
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

  // Validate course_id format
  if (body.course_id && !UUID_RE.test(String(body.course_id))) {
    return NextResponse.json({ error: 'Invalid ID format' }, { status: 400 })
  }

  // Validate scheduled_start
  if (!body.scheduled_start) {
    return NextResponse.json({ error: 'scheduled_start is required' }, { status: 400 })
  }
  const startDate = new Date(body.scheduled_start as string)
  if (isNaN(startDate.getTime())) {
    return NextResponse.json({ error: 'scheduled_start is not a valid date' }, { status: 400 })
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

  try {
    const { data, error } = await supabase
      .from('study_sessions')
      .insert({
        user_id: user.id,
        course_id: body.course_id || null,
        scheduled_start: startDate.toISOString(),
        scheduled_end: body.scheduled_end ? new Date(body.scheduled_end as string).toISOString() : null,
        status: VALID_STATUSES.includes(body.status as string) ? body.status : 'scheduled',
        title: typeof body.title === 'string' ? body.title.slice(0, 500) : '',
        notes: typeof body.notes === 'string' ? body.notes.slice(0, 5000) : null,
      })
      .select()
      .single()

    if (error) {
      console.error('[study-sessions POST]', error)
      return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
    return NextResponse.json(data)
  } catch (err) {
    console.error('[study-sessions POST]', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
