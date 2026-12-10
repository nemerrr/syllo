import { createServerSupabaseClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export const runtime = 'edge'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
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

  const STATUS_VALUES = ['not_started', 'in_progress', 'submitted', 'ready'] as const
  const IMPORTANCE_VALUES = ['low', 'medium', 'high', 'critical'] as const

  // Whitelist allowed fields — never spread raw body into DB
  const payload: Record<string, unknown> = {}

  if (body.title !== undefined) payload.title = String(body.title).slice(0, 500)
  if (body.description !== undefined) payload.description = String(body.description).slice(0, 5000)
  if (body.status !== undefined) {
    if (!(STATUS_VALUES as readonly string[]).includes(body.status as string)) {
      return NextResponse.json({ error: `status must be one of: ${STATUS_VALUES.join(', ')}` }, { status: 400 })
    }
    payload.status = body.status
  }
  if (body.due_date !== undefined) payload.due_date = body.due_date
  if (body.estimated_hours !== undefined) payload.estimated_hours = Number(body.estimated_hours)
  if (body.importance !== undefined) {
    if (!(IMPORTANCE_VALUES as readonly string[]).includes(body.importance as string)) {
      return NextResponse.json({ error: `importance must be one of: ${IMPORTANCE_VALUES.join(', ')}` }, { status: 400 })
    }
    payload.importance = body.importance
  }

  try {
    const { data, error } = await supabase
      .from('assignments')
      .update(payload)
      .eq('id', params.id)
      .eq('user_id', user.id)
      .select()
      .single()

    if (error) {
      console.error('[assignments PATCH]', error)
      return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
    return NextResponse.json(data)
  } catch (err) {
    console.error('[assignments PATCH]', err)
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
    const { error } = await supabase.from('assignments').delete().eq('id', params.id).eq('user_id', user.id)
    if (error) {
      console.error('[assignments DELETE]', error)
      return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('[assignments DELETE]', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
