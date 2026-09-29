import { createServerSupabaseClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { getPlanLimit } from '@/lib/credits'

export const runtime = 'edge'

export async function GET() {
  const supabase = createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const today = new Date().toISOString().split('T')[0]

  const [profileRes, creditsRes] = await Promise.all([
    supabase.from('student_profiles').select('plan').eq('user_id', user.id).single(),
    supabase.from('daily_credits').select('credits_used').eq('user_id', user.id).eq('date', today).single(),
  ])

  const plan = profileRes.data?.plan || 'free'
  const limit = getPlanLimit(plan)
  const used = creditsRes.data?.credits_used || 0

  return NextResponse.json({ used, limit, plan, remaining: Math.max(0, limit - used) })
}
