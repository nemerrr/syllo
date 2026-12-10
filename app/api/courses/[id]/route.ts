import { createServerSupabaseClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export const runtime = 'edge'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export async function GET(_: Request, { params }: { params: { id: string } }) {
  if (!UUID_RE.test(params.id)) {
    return NextResponse.json({ error: 'Invalid ID format' }, { status: 400 })
  }

  const supabase = createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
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
  } catch (err) {
    console.error('[courses GET]', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function PUT(req: Request, { params }: { params: { id: string } }) {
  if (!UUID_RE.test(params.id)) {
    return NextResponse.json({ error: 'Invalid ID format' }, { status: 400 })
  }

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

  try {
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
        ...(weekly_hours !== undefined && (() => {
          const h = Number(weekly_hours)
          return !isNaN(h) && h >= 0 && h <= 168 ? { weekly_hours: h } : {}
        })()),
        ...(target_grade !== undefined && { target_grade: String(target_grade).slice(0, 10) }),
        ...(credits !== undefined && (() => {
          const c = Number(credits)
          return !isNaN(c) && c >= 0 && c <= 30 ? { credits: c } : {}
        })()),
        ...(is_active !== undefined && { is_active: Boolean(is_active) }),
      })
      .eq('id', params.id)
      .eq('user_id', user.id)
      .select()
      .single()

    if (error) {
      console.error('[courses PUT]', error)
      return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
    return NextResponse.json(data)
  } catch (err) {
    console.error('[courses PUT]', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(_: Request, { params }: { params: { id: string } }) {
  if (!UUID_RE.test(params.id)) {
    return NextResponse.json({ error: 'Invalid ID format' }, { status: 400 })
  }

  const supabase = createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    // 1. Fetch all documents for this course so we can delete their chunks
    const { data: docs, error: docsErr } = await supabase
      .from('documents')
      .select('id')
      .eq('course_id', params.id)
      .eq('user_id', user.id)

    if (docsErr) {
      console.error('[courses DELETE] fetch documents', docsErr)
      return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }

    // 2. Delete document_chunks for all documents in this course
    if (docs && docs.length > 0) {
      const docIds = docs.map((d) => d.id)
      const { error: chunksErr } = await supabase
        .from('document_chunks')
        .delete()
        .in('document_id', docIds)

      if (chunksErr) {
        console.error('[courses DELETE] delete document_chunks', chunksErr)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
      }
    }

    // 3. Delete documents for this course
    const { error: deleteDocsErr } = await supabase
      .from('documents')
      .delete()
      .eq('course_id', params.id)
      .eq('user_id', user.id)

    if (deleteDocsErr) {
      console.error('[courses DELETE] delete documents', deleteDocsErr)
      return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }

    // 4. Delete assignments for this course
    const { error: assignmentsErr } = await supabase
      .from('assignments')
      .delete()
      .eq('course_id', params.id)
      .eq('user_id', user.id)

    if (assignmentsErr) {
      console.error('[courses DELETE] delete assignments', assignmentsErr)
      return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }

    // 5. Delete exams for this course
    const { error: examsErr } = await supabase
      .from('exams')
      .delete()
      .eq('course_id', params.id)
      .eq('user_id', user.id)

    if (examsErr) {
      console.error('[courses DELETE] delete exams', examsErr)
      return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }

    // 6. Delete the course itself
    const { error: courseErr } = await supabase
      .from('courses')
      .delete()
      .eq('id', params.id)
      .eq('user_id', user.id)

    if (courseErr) {
      console.error('[courses DELETE] delete course', courseErr)
      return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }

    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('[courses DELETE]', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
