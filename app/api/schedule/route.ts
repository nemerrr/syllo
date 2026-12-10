import { createServerSupabaseClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export const runtime = 'edge'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export async function GET() {
  const supabase = createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data, error } = await supabase
    .from('class_schedule')
    .select('*, courses(name, code, color, icon, professor)')
    .eq('user_id', user.id)
    .order('start_time')

  if (error) {
    console.error('[schedule GET]', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
  return NextResponse.json(data || [])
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
  const { course_id, day_of_week, start_time, end_time, room, section } = body

  if (!course_id || !day_of_week || !start_time || !end_time) {
    return NextResponse.json({ error: 'course_id, day_of_week, start_time, end_time required' }, { status: 400 })
  }

  if (!UUID_RE.test(String(course_id))) {
    return NextResponse.json({ error: 'Invalid ID format' }, { status: 400 })
  }

  const validDays = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']
  if (!validDays.includes(day_of_week as string)) {
    return NextResponse.json({ error: 'Invalid day_of_week' }, { status: 400 })
  }

  // Verify course ownership
  const { data: course } = await supabase
    .from('courses')
    .select('id')
    .eq('id', course_id)
    .eq('user_id', user.id)
    .single()

  if (!course) return NextResponse.json({ error: 'Course not found' }, { status: 404 })

  const { data, error } = await supabase
    .from('class_schedule')
    .insert({
      user_id: user.id,
      course_id,
      day_of_week,
      start_time,
      end_time,
      room: room ? String(room).slice(0, 50) : null,
      section: section ? String(section).slice(0, 20) : null,
    })
    .select()
    .single()

  if (error) {
    console.error('[schedule POST]', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
  return NextResponse.json(data)
}

export async function DELETE(req: Request) {
  const supabase = createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const id = searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 })
  if (!UUID_RE.test(id)) return NextResponse.json({ error: 'Invalid ID format' }, { status: 400 })

  const { error } = await supabase
    .from('class_schedule')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id)

  if (error) {
    console.error('[schedule DELETE]', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
  return NextResponse.json({ ok: true })
}
