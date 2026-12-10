import { createServerSupabaseClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export const runtime = 'edge'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export async function GET() {
  const supabase = createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data, error } = await supabase
    .from('quiz_attempts')
    .select('*')
    .eq('user_id', user.id)
    .order('completed_at', { ascending: false })
    .limit(20)

  if (error) {
    console.error('[quiz-attempts]', error)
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
  const { course_id, score, correct_count, total_count, topic_scores, quiz_id } = body

  if (!course_id || typeof course_id !== 'string' || !UUID_RE.test(course_id)) {
    return NextResponse.json({ error: 'course_id is required and must be a valid UUID' }, { status: 400 })
  }
  if (typeof score !== 'number' || typeof correct_count !== 'number' || typeof total_count !== 'number') {
    return NextResponse.json({ error: 'score, correct_count, and total_count are required numbers' }, { status: 400 })
  }

  // Verify the course belongs to this user
  const { data: course } = await supabase
    .from('courses')
    .select('id')
    .eq('id', course_id)
    .eq('user_id', user.id)
    .single()

  if (!course) return NextResponse.json({ error: 'Course not found' }, { status: 404 })

  const now = new Date().toISOString()

  // Save the quiz attempt
  const { data: attempt, error: attemptError } = await supabase
    .from('quiz_attempts')
    .insert({
      user_id: user.id,
      course_id,
      quiz_id: quiz_id || null,
      score,
      correct_count,
      total_count,
      completed_at: now,
    })
    .select()
    .single()

  if (attemptError) return NextResponse.json({ error: attemptError.message }, { status: 500 })

  // Update topic_progress for each topic in topic_scores (cap at 50 to prevent abuse)
  if (topic_scores && typeof topic_scores === 'object') {
    const topics = (Object.entries(topic_scores) as [string, { correct: number; total: number }][]).slice(0, 50)

    for (const [topic, counts] of topics) {
      const newMastery = counts.total > 0
        ? Math.round((counts.correct / counts.total) * 100)
        : 0

      // Check if existing record exists
      const { data: existing } = await supabase
        .from('topic_progress')
        .select('mastery_score')
        .eq('user_id', user.id)
        .eq('topic', topic)
        .eq('course_id', course_id)
        .single()

      const masteryScore = existing
        ? Math.round(existing.mastery_score * 0.7 + newMastery * 0.3)
        : newMastery

      await supabase
        .from('topic_progress')
        .upsert(
          {
            user_id: user.id,
            course_id,
            topic,
            mastery_score: masteryScore,
            last_attempt_at: now,
          },
          { onConflict: 'user_id,topic,course_id' }
        )
    }
  }

  return NextResponse.json(attempt)
}
