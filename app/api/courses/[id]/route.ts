import { createServerSupabaseClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export const runtime = 'edge'

export async function GET(_: Request, { params }: { params: { id: string } }) {
  const supabase = createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const [courseRes, docsRes, assignmentsRes, examsRes] = await Promise.all([
    supabase.from('courses').select('*').eq('id', params.id).eq('user_id', user.id).single(),
    supabase.from('documents').select('*').eq('course_id', params.id).eq('user_id', user.id).order('created_at', { ascending: false }),
    supabase.from('assignments').select('*').eq('course_id', params.id).eq('user_id', user.id).order('due_date'),
    supabase.from('exams').select('*').eq('course_id', params.id).eq('user_id', user.id).order('exam_date'),
  ])

  if (courseRes.error || !courseRes.data) return NextResponse.json({ error: 'Not found' }, { status: 404 })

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

  let body: Record<string, unknown>
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 })
  }

  // Whitelist updatable fields — never pass raw body to update()
  const {
    name, code, professor, professor_email, professor_office, professor_hours,
    color, icon, difficulty, weekly_hours, target_grade, credits, is_active,
  } = body

  const { data, error } = await supabase
    .from('courses')
    .update({
      ...(name !== undefined && { name: String(name).slice(0, 200) }),
      ...(code !== undefined && { code: String(code).slice(0, 20) }),
      ...(professor !== undefined && { professor: String(professor).slice(0, 200) }),
      ...(professor_email !== undefined && { professor_email: String(professor_email).slice(0, 200) }),
      ...(professor_office !== undefined && { professor_office: String(professor_office).slice(0, 200) }),
      ...(professor_hours !== undefined && { professor_hours: String(professor_hours).slice(0, 200) }),
      ...(color !== undefined && /^#[0-9a-fA-F]{3,8}$/.test(String(color)) && { color: String(color) }),
      ...(icon !== undefined && { icon: String(icon).slice(0, 50) }),
      ...(difficulty !== undefined && ['easy', 'medium', 'hard'].includes(difficulty as string) && { difficulty }),
      ...(weekly_hours !== undefined && { weekly_hours: Number(weekly_hours) }),
      ...(target_grade !== undefined && { target_grade: String(target_grade).slice(0, 5) }),
      ...(credits !== undefined && { credits: Number(credits) }),
      ...(is_active !== undefined && { is_active: Boolean(is_active) }),
    })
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
