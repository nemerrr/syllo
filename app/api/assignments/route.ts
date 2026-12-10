import { createServerSupabaseClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export const runtime = 'edge'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function stripHtml(str: string): string {
  return str.replace(/<[^>]*>/g, '')
}

export async function GET(req: Request) {
  const supabase = createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const courseId = searchParams.get('courseId')

  if (courseId && !UUID_RE.test(courseId)) {
    return NextResponse.json({ error: 'Invalid ID format' }, { status: 400 })
  }

  let query = supabase
    .from('assignments')
    .select('*, courses(name, color, code)')
    .eq('user_id', user.id)
    .order('due_date')

  if (courseId) query = query.eq('course_id', courseId)

  try {
    const { data, error } = await query
    if (error) {
      console.error('[assignments GET]', error)
      return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
    return NextResponse.json(data)
  } catch (err) {
    console.error('[assignments GET]', err)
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

  // Whitelist allowed fields — never spread raw body into DB
  const { course_id, title, description, due_date, estimated_hours, importance, status } = body

  if (!course_id || !title || !due_date) {
    return NextResponse.json({ error: 'course_id, title, and due_date are required' }, { status: 400 })
  }

  if (!UUID_RE.test(String(course_id))) {
    return NextResponse.json({ error: 'Invalid ID format' }, { status: 400 })
  }

  // Validate title
  if (typeof title !== 'string' || title.trim().length === 0) {
    return NextResponse.json({ error: 'title must be a non-empty string' }, { status: 400 })
  }
  const cleanTitle = stripHtml(String(title)).trim()
  if (cleanTitle.length === 0 || cleanTitle.length > 200) {
    return NextResponse.json({ error: 'title must be 1–200 characters after stripping HTML' }, { status: 400 })
  }

  // Validate due_date
  let parsedDate: Date
  try {
    parsedDate = new Date(due_date as string)
    if (isNaN(parsedDate.getTime())) {
      return NextResponse.json({ error: 'due_date is not a valid date' }, { status: 400 })
    }
  } catch {
    return NextResponse.json({ error: 'due_date is not a valid date' }, { status: 400 })
  }
  const year = parsedDate.getFullYear()
  if (year < 1900 || year > 2100) {
    return NextResponse.json({ error: 'due_date must be between year 1900 and 2100' }, { status: 400 })
  }
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  if (parsedDate < today) {
    return NextResponse.json({ error: 'due_date cannot be in the past' }, { status: 400 })
  }

  // Validate estimated_hours
  if (estimated_hours !== undefined && estimated_hours !== null) {
    const eh = Number(estimated_hours)
    if (isNaN(eh) || eh < 0 || eh > 1000) {
      return NextResponse.json({ error: 'estimated_hours must be a number between 0 and 1000' }, { status: 400 })
    }
  }

  // Validate importance
  const VALID_IMPORTANCE = ['low', 'medium', 'high', 'critical'] as const
  if (importance !== undefined && importance !== null && !VALID_IMPORTANCE.includes(importance as typeof VALID_IMPORTANCE[number])) {
    return NextResponse.json({ error: 'importance must be one of: low, medium, high, critical' }, { status: 400 })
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
      title: cleanTitle,
      description: description ? stripHtml(String(description)).slice(0, 2000) : '',
      due_date: parsedDate.toISOString(),
      estimated_hours: estimated_hours !== undefined && estimated_hours !== null ? Number(estimated_hours) : 2,
      importance: VALID_IMPORTANCE.includes(importance as typeof VALID_IMPORTANCE[number]) ? importance as string : 'medium',
      status: ['not_started', 'in_progress', 'submitted', 'ready'].includes(status as string) ? status as string : 'not_started',
    })
    .select()
    .single()

  if (error) {
    console.error('[assignments POST]', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
  return NextResponse.json(data)
}
