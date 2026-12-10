import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { getAdminUser } from '@/lib/admin-auth'

export const dynamic = 'force-dynamic'

export async function GET(req: Request) {
  const user = await getAdminUser()
  if (!user) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const { searchParams } = new URL(req.url)
  const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10))
  const pageSize = Math.min(100, Math.max(1, parseInt(searchParams.get('pageSize') || '25', 10)))

  const service = createServiceClient()

  // Fetch paginated auth users
  const authRes = await service.auth.admin.listUsers({ page, perPage: pageSize })

  if (authRes.error) {
    console.error('[admin users]', authRes.error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }

  const authUsers = authRes.data.users || []
  const userIds = authUsers.map(u => u.id)

  if (userIds.length === 0) {
    return NextResponse.json({ users: [], page, pageSize, total: 0 })
  }

  // Only fetch data for the users on THIS page (not all users)
  const today = new Date().toISOString().split('T')[0]

  const [profilesRes, coursesRes, docsRes, messagesRes, quizRes, assignmentsRes, creditsRes] = await Promise.all([
    service.from('student_profiles').select('*').in('user_id', userIds),
    service.from('courses').select('id, user_id, name, is_active').in('user_id', userIds),
    service.from('documents').select('id, user_id').in('user_id', userIds),
    service.from('ai_messages').select('id, user_id, created_at, role').in('user_id', userIds).eq('role', 'user').order('created_at', { ascending: false }).limit(500),
    service.from('quiz_attempts').select('id, user_id').in('user_id', userIds),
    service.from('assignments').select('id, user_id').in('user_id', userIds),
    service.from('daily_credits').select('user_id, credits_used').eq('date', today).in('user_id', userIds),
  ])

  // Build lookup maps
  const profileMap: Record<string, Record<string, unknown>> = {}
  for (const p of profilesRes.data || []) {
    profileMap[p.user_id] = p
  }

  const userCourses: Record<string, string[]> = {}
  for (const c of coursesRes.data || []) {
    if (!userCourses[c.user_id]) userCourses[c.user_id] = []
    userCourses[c.user_id].push(c.name)
  }

  const userDocs: Record<string, number> = {}
  for (const d of docsRes.data || []) {
    userDocs[d.user_id] = (userDocs[d.user_id] || 0) + 1
  }

  const userMessages: Record<string, number> = {}
  const userLastActive: Record<string, string> = {}
  for (const m of messagesRes.data || []) {
    userMessages[m.user_id] = (userMessages[m.user_id] || 0) + 1
    if (!userLastActive[m.user_id] || m.created_at > userLastActive[m.user_id]) {
      userLastActive[m.user_id] = m.created_at
    }
  }

  const userQuizzes: Record<string, number> = {}
  for (const q of quizRes.data || []) {
    userQuizzes[q.user_id] = (userQuizzes[q.user_id] || 0) + 1
  }

  const userAssignments: Record<string, number> = {}
  for (const a of assignmentsRes.data || []) {
    userAssignments[a.user_id] = (userAssignments[a.user_id] || 0) + 1
  }

  const userCredits: Record<string, number> = {}
  for (const c of creditsRes.data || []) {
    userCredits[c.user_id] = c.credits_used || 0
  }

  const users = authUsers.map(u => {
    const profile = profileMap[u.id] as Record<string, unknown> | undefined
    return {
      id: u.id,
      email: u.email || '',
      created_at: u.created_at,
      last_sign_in: u.last_sign_in_at || null,
      full_name: (profile?.full_name as string) || null,
      university: (profile?.university as string) || null,
      major: (profile?.major as string) || null,
      year: (profile?.year as number) || null,
      semester: (profile?.semester as string) || null,
      plan: (profile?.plan as string) || null,
      has_profile: !!profile,
      courses: userCourses[u.id] || [],
      documents_count: userDocs[u.id] || 0,
      ai_messages: userMessages[u.id] || 0,
      quizzes_taken: userQuizzes[u.id] || 0,
      assignments_count: userAssignments[u.id] || 0,
      last_active: userLastActive[u.id] || u.last_sign_in_at || null,
      credits_used_today: userCredits[u.id] || 0,
    }
  })

  // Sort by most recent signup first
  users.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())

  // Use the total from auth API (actual total count, not page size)
  const total = (authRes.data as unknown as { total?: number }).total ?? authUsers.length

  return NextResponse.json({ users, page, pageSize, total })
}
