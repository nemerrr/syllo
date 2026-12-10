import { createServerSupabaseClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export const runtime = 'edge'

export async function GET() {
  const supabase = createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data, error } = await supabase
    .from('courses')
    .select('*')
    .eq('user_id', user.id)
    .eq('is_active', true)
    .order('created_at', { ascending: false })

  if (error) {
    console.error('[courses GET]', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
  return NextResponse.json(data)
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

  // Validate required fields
  if (!body.name || !body.color) {
    return NextResponse.json({ error: 'name and color are required' }, { status: 400 })
  }

  const DIFFICULTY_VALUES = ['easy', 'medium', 'hard'] as const
  type Difficulty = typeof DIFFICULTY_VALUES[number]

  const difficulty: Difficulty = (DIFFICULTY_VALUES as readonly string[]).includes(body.difficulty as string) ? body.difficulty as Difficulty : 'medium'

  // Whitelist allowed fields — never spread raw body into DB
  const payload: Record<string, unknown> = {
    user_id: user.id,
    name: String(body.name).slice(0, 500),
    color: String(body.color).slice(0, 50),
    difficulty,
  }

  if (body.code !== undefined) payload.code = String(body.code).slice(0, 100)
  if (body.professor !== undefined) payload.professor = String(body.professor).slice(0, 200)
  if (body.professor_email !== undefined) payload.professor_email = String(body.professor_email).slice(0, 200)
  if (body.professor_office !== undefined) payload.professor_office = String(body.professor_office).slice(0, 200)
  if (body.professor_hours !== undefined) payload.professor_hours = String(body.professor_hours).slice(0, 200)
  if (body.icon !== undefined) payload.icon = String(body.icon).slice(0, 50)
  if (body.weekly_hours !== undefined) payload.weekly_hours = Number(body.weekly_hours)
  if (body.target_grade !== undefined) payload.target_grade = String(body.target_grade).slice(0, 10)
  if (body.credits !== undefined) payload.credits = Number(body.credits)
  if (body.is_active !== undefined) payload.is_active = Boolean(body.is_active)

  const { data, error } = await supabase
    .from('courses')
    .insert(payload)
    .select()
    .single()

  if (error) {
    console.error('[courses POST]', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
  return NextResponse.json(data)
}
