import { createServerSupabaseClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function GET(_: Request, { params }: { params: { id: string } }) {
  const supabase = createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const [courseRes, docsRes, assignmentsRes, examsRes] = await Promise.all([
    supabase.from('courses').select('*').eq('id', params.id).eq('user_id', user.id).single(),
    supabase.from('documents').select('*').eq('course_id', params.id).order('created_at', { ascending: false }),
    supabase.from('assignments').select('*').eq('course_id', params.id).order('due_date'),
    supabase.from('exams').select('*').eq('course_id', params.id).order('exam_date'),
  ])

  if (courseRes.error) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  return NextResponse.json({
    course: courseRes.data,
    documents: docsRes.data || [],
    assignments: assignmentsRes.data || [],
    exams: examsRes.data || [],
  })
}

export async function PUT(req: Request, { params }: { params: { id: string } }) {
  const supabase = createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  const { data, error } = await supabase
    .from('courses')
    .update(body)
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
    .from('courses')
    .update({ is_active: false })
    .eq('id', params.id)
    .eq('user_id', user.id)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true })
}
