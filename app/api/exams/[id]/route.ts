import { createServerSupabaseClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export const runtime = 'edge'

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const supabase = createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  let body: Record<string, unknown>
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 })
  }

  const STATUS_VALUES = ['upcoming', 'completed'] as const

  // Whitelist allowed fields — never spread raw body into DB
  const payload: Record<string, unknown> = {}

  if (body.title !== undefined) payload.title = String(body.title).slice(0, 500)
  if (body.exam_date !== undefined) payload.exam_date = body.exam_date
  if (body.weight !== undefined) {
    const w = Number(body.weight)
    if (isNaN(w) || w < 0 || w > 100) {
      return NextResponse.json({ error: 'weight must be between 0 and 100' }, { status: 400 })
    }
    payload.weight = w
  }
  if (body.status !== undefined) {
    if (!(STATUS_VALUES as readonly string[]).includes(body.status as string)) {
      return NextResponse.json({ error: `status must be one of: ${STATUS_VALUES.join(', ')}` }, { status: 400 })
    }
    payload.status = body.status
  }
  if (body.score !== undefined) {
    const s = Number(body.score)
    if (isNaN(s) || s < 0 || s > 100) {
      return NextResponse.json({ error: 'score must be between 0 and 100' }, { status: 400 })
    }
    payload.score = s
  }
  if (body.preparation_hours !== undefined) payload.preparation_hours = Number(body.preparation_hours)

  // Verify ownership via the exam's course
  const { data: exam } = await supabase
    .from('exams')
    .select('id, course_id')
    .eq('id', params.id)
    .eq('user_id', user.id)
    .single()

  if (!exam) return NextResponse.json({ error: 'Exam not found' }, { status: 404 })

  // Verify course ownership
  const { data: course } = await supabase
    .from('courses')
    .select('id')
    .eq('id', exam.course_id)
    .eq('user_id', user.id)
    .single()

  if (!course) return NextResponse.json({ error: 'Course not found' }, { status: 404 })

  const { data, error } = await supabase
    .from('exams')
    .update(payload)
    .eq('id', params.id)
    .eq('user_id', user.id)
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

export async function DELETE(_: Request, { params }: { params: { id: string } }) {
  const supabase = createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { error } = await supabase
    .from('exams')
    .delete()
    .eq('id', params.id)
    .eq('user_id', user.id)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true })
}
