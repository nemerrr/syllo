import { createServerSupabaseClient, createServiceClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { rateLimit } from '@/lib/ratelimit'

export async function POST() {
  const supabase = createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  if (!rateLimit(user.id, 'delete-account', 3, 60_000)) {
    return NextResponse.json({ error: 'Too many requests.' }, { status: 429 })
  }

  const serviceClient = createServiceClient()

  try {
    // Delete auth user FIRST — this is the most likely to fail (admin API).
    // If it fails, no data is lost. Cascade delete handles most related data.
    const { error } = await serviceClient.auth.admin.deleteUser(user.id)
    if (error) throw error

    // Hard-delete all user data that may have survived cascade
    await Promise.all([
      serviceClient.from('ai_messages').delete().eq('user_id', user.id),
      serviceClient.from('quiz_attempts').delete().eq('user_id', user.id),
      serviceClient.from('topic_progress').delete().eq('user_id', user.id),
      serviceClient.from('study_sessions').delete().eq('user_id', user.id),
      serviceClient.from('document_chunks').delete().eq('user_id', user.id),
    ])
    await serviceClient.from('documents').delete().eq('user_id', user.id)
    await Promise.all([
      serviceClient.from('assignments').delete().eq('user_id', user.id),
      serviceClient.from('exams').delete().eq('user_id', user.id),
    ])
    await serviceClient.from('ai_conversations').delete().eq('user_id', user.id)
    await serviceClient.from('courses').delete().eq('user_id', user.id)
    await serviceClient.from('student_profiles').delete().eq('user_id', user.id)

    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('Account deletion error:', err)
    return NextResponse.json({ error: 'Failed to delete account. Please contact support.' }, { status: 500 })
  }
}
