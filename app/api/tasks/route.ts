import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'

export const runtime = 'edge'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export async function GET(request: NextRequest) {
  try {
    const supabase = createServerSupabaseClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { searchParams } = new URL(request.url)
    const courseId = searchParams.get('courseId')

    let query = supabase
      .from('tasks')
      .select('*')
      .eq('user_id', user.id)
      .eq('completed', false)
      .order('priority_score', { ascending: false })

    if (courseId) {
      query = query.eq('course_id', courseId)
    }

    const { data, error } = await query
    if (error) throw error
    return NextResponse.json(data)
  } catch {
    return NextResponse.json({ error: 'Failed to fetch tasks' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = createServerSupabaseClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    let body: Record<string, unknown>
    try {
      body = await request.json()
    } catch {
      return NextResponse.json({ error: 'Invalid request body' }, { status: 400 })
    }

    // Validate & verify course belongs to user if course_id is provided
    if (body.course_id) {
      if (!UUID_RE.test(String(body.course_id))) {
        return NextResponse.json({ error: 'Invalid ID format' }, { status: 400 })
      }
      const { data: course } = await supabase
        .from('courses')
        .select('id')
        .eq('id', body.course_id)
        .eq('user_id', user.id)
        .single()
      if (!course) return NextResponse.json({ error: 'Course not found' }, { status: 404 })
    }

    const VALID_TYPES = ['study', 'assignment', 'exam', 'review', 'other']
    const { data, error } = await supabase
      .from('tasks')
      .insert({
        user_id: user.id,
        title: typeof body.title === 'string' ? body.title.slice(0, 500) : '',
        course_id: body.course_id,
        priority_score: Math.max(0, Math.min(100, Number(body.priority_score) || 0)),
        due_date: body.due_date || null,
        estimated_minutes: Math.max(0, Math.min(1440, Number(body.estimated_minutes) || 0)),
        type: VALID_TYPES.includes(body.type as string) ? body.type : 'other',
        source_id: typeof body.source_id === 'string' ? body.source_id.slice(0, 100) : null,
      })
      .select()
      .single()

    if (error) throw error
    return NextResponse.json(data, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Failed to create task' }, { status: 500 })
  }
}
