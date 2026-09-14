import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const supabase = createServerSupabaseClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const [courseRes, documentsRes, assignmentsRes, examsRes] = await Promise.all([
      supabase.from('courses').select('*').eq('id', params.id).eq('user_id', user.id).single(),
      supabase.from('documents').select('*').eq('course_id', params.id).eq('user_id', user.id),
      supabase.from('assignments').select('*').eq('course_id', params.id).eq('user_id', user.id),
      supabase.from('exams').select('*').eq('course_id', params.id).eq('user_id', user.id),
    ])

    if (!courseRes.data) return NextResponse.json({ error: 'Course not found' }, { status: 404 })

    return NextResponse.json({
      course: courseRes.data,
      documents: documentsRes.data || [],
      assignments: assignmentsRes.data || [],
      exams: examsRes.data || [],
    })
  } catch {
    return NextResponse.json({ error: 'Failed to fetch course' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const supabase = createServerSupabaseClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const body = await request.json()
    const { data, error } = await supabase
      .from('courses')
      .update(body)
      .eq('id', params.id)
      .eq('user_id', user.id)
      .select()
      .single()

    if (error) throw error
    return NextResponse.json(data)
  } catch {
    return NextResponse.json({ error: 'Failed to update course' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const supabase = createServerSupabaseClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { error } = await supabase
      .from('courses')
      .update({ is_active: false })
      .eq('id', params.id)
      .eq('user_id', user.id)

    if (error) throw error
    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Failed to delete course' }, { status: 500 })
  }
}
