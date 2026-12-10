import { createServerSupabaseClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export const runtime = 'edge'

function stripHtml(str: string): string {
  return str.replace(/<[^>]*>/g, '')
}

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

  // Whitelist allowed fields — never allow plan, stripe_customer_id, stripe_subscription_id, id, or user_id from client
  const ALLOWED_FIELDS = ['full_name', 'university', 'major', 'year', 'semester', 'study_preferences', 'onboarding_completed'] as const
  const HTML_STRIP_FIELDS: ReadonlySet<string> = new Set(['full_name', 'university', 'major'])
  const MAX_LENGTHS: Record<string, number> = { full_name: 200, university: 200, major: 200, year: 20, semester: 20 }
  const payload: Record<string, unknown> = { user_id: user.id, updated_at: new Date().toISOString() }
  for (const field of ALLOWED_FIELDS) {
    if (body[field] !== undefined) {
      let val = body[field]
      if (typeof val === 'string') {
        if (HTML_STRIP_FIELDS.has(field)) val = stripHtml(val)
        if (MAX_LENGTHS[field]) val = (val as string).slice(0, MAX_LENGTHS[field])
      }
      payload[field] = val
    }
  }

  const { data, error } = await supabase
    .from('student_profiles')
    .upsert(payload, { onConflict: 'user_id' })
    .select()
    .single()

  if (error) {
    console.error('[profile PUT]', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
  return NextResponse.json(data)
}
