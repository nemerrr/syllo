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
    .from('exams')
    .select('*, courses(name, color, code)')
    .eq('user_id', user.id)
    .order('exam_date')

  if (courseId) query = query.eq('course_id', courseId)

  try {
    const { data, error } = await query
    if (error) {
      console.error('[exams GET]', error)
      return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
    return NextResponse.json(data)
  } catch (err) {
    console.error('[exams GET]', err)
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
  const { course_id, title, exam_date, weight, status, preparation_hours } = body

  if (!course_id || !title || !exam_date) {
    return NextResponse.json({ error: 'course_id, title, and exam_date are required' }, { status: 400 })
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

  // Validate preparation_hours
  if (preparation_hours !== undefined && preparation_hours !== null) {
    const ph = Number(preparation_hours)
    if (isNaN(ph) || ph < 0 || ph > 100) {
      return NextResponse.json({ error: 'preparation_hours must be a number between 0 and 100' }, { status: 400 })
    }
  }

  // Validate weight
  if (weight !== undefined && weight !== null) {
    const w = Number(weight)
    if (isNaN(w) || w < 1 || w > 100) {
      return NextResponse.json({ error: 'weight must be a number between 1 and 100' }, { status: 400 })
    }
  }

  // Validate exam_date
  let parsedDate: Date
  try {
    parsedDate = new Date(exam_date as string)
    if (isNaN(parsedDate.getTime())) {
      return NextResponse.json({ error: 'exam_date is not a valid date' }, { status: 400 })
    }
  } catch {
    return NextResponse.json({ error: 'exam_date is not a valid date' }, { status: 400 })
  }
  const year = parsedDate.getFullYear()
  if (year < 1900 || year > 2100) {
    return NextResponse.json({ error: 'exam_date must be between year 1900 and 2100' }, { status: 400 })
  }
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  if (parsedDate < today) {
    return NextResponse.json({ error: 'exam_date cannot be in the past' }, { status: 400 })
  }

  // Verify the course belongs to this user
  const { data: course } = await supabase
    .from('courses')
    .select('id')
    .eq('id', course_id)
    .eq('user_id', user.id)
    .single()

  if (!course) return NextResponse.json({ error: 'Course not found' }, { status: 404 })

  // Check that adding this weight won't push the course total over 100%
  if (weight !== undefined && weight !== null) {
    const newWeight = Number(weight)
    const { data: existingExams } = await supabase
      .from('exams')
      .select('weight')
      .eq('course_id', course_id)
      .eq('user_id', user.id)
    const currentTotal = (existingExams ?? []).reduce((sum, e) => sum + (Number(e.weight) || 0), 0)
    if (currentTotal + newWeight > 100) {
      return NextResponse.json(
        { error: `Adding this weight (${newWeight}%) would exceed 100% total for this course (current total: ${currentTotal}%)` },
        { status: 400 }
      )
    }
  }

  const { data, error } = await supabase
    .from('exams')
    .insert({
      user_id: user.id,
      course_id,
      title: cleanTitle,
      exam_date: parsedDate.toISOString(),
      ...(weight !== undefined && weight !== null && { weight: Number(weight) }),
      status: ['upcoming', 'completed'].includes(status as string) ? status as string : 'upcoming',
      ...(preparation_hours !== undefined && preparation_hours !== null && { preparation_hours: Number(preparation_hours) }),
    })
    .select()
    .single()

  if (error) {
    console.error('[exams POST]', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
  return NextResponse.json(data)
}
