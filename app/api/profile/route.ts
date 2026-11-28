import { createServerSupabaseClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export const runtime = 'edge'

export async function GET() {
  const supabase = createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data } = await supabase
    .from('student_profiles')
    .select('*')
    .eq('user_id', user.id)
    .single()

  return NextResponse.json(data || {})
}

export async function PUT(req: Request) {
  const supabase = createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  let body: Record<string, unknown>
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 })
  }

  // Whitelist allowed fields — never allow plan, id, or user_id from client
  const ALLOWED_FIELDS = ['full_name', 'university', 'major', 'year', 'semester', 'study_preferences', 'onboarding_completed'] as const
  const MAX_LENGTHS: Record<string, number> = { full_name: 200, university: 200, major: 200, year: 20, semester: 20 }
  const payload: Record<string, unknown> = { user_id: user.id, updated_at: new Date().toISOString() }
  for (const field of ALLOWED_FIELDS) {
    if (body[field] !== undefined) {
      const val = body[field]
      payload[field] = typeof val === 'string' && MAX_LENGTHS[field] ? val.slice(0, MAX_LENGTHS[field]) : val
    }
  }

  const { data, error } = await supabase
    .from('student_profiles')
    .upsert(payload, { onConflict: 'user_id' })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}
