import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { getAdminUser } from '@/lib/admin-auth'

export const dynamic = 'force-dynamic'

export async function POST(req: Request) {
  const user = await getAdminUser()
  if (!user) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  let action: string, userId: string, value: string | undefined
  try {
    const body = await req.json()
    action = body.action
    userId = body.userId
    value = body.value
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 })
  }

  if (!userId || typeof userId !== 'string') {
    return NextResponse.json({ error: 'userId is required' }, { status: 400 })
  }
  const service = createServiceClient()

  if (action === 'reset_credits') {
    const today = new Date().toISOString().split('T')[0]
    const { error } = await service
      .from('daily_credits')
      .upsert({ user_id: userId, date: today, credits_used: 0 }, { onConflict: 'user_id,date' })

    if (error) {
      console.error('[admin credits]', error)
      return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
    return NextResponse.json({ ok: true })
  }

  if (action === 'change_plan') {
    const plan = value === 'pro' ? 'pro' : value === 'plus' ? 'plus' : 'free'
    const { error } = await service
      .from('student_profiles')
      .update({ plan })
      .eq('user_id', userId)

    if (error) {
      console.error('[admin credits]', error)
      return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
    return NextResponse.json({ ok: true, plan })
  }

  return NextResponse.json({ error: 'Unknown action' }, { status: 400 })
}
