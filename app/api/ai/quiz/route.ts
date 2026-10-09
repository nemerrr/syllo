import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { generateQuizFromCourse } from '@/services/quiz/generator'
import { rateLimit } from '@/lib/ratelimit'

export const runtime = 'edge'

export async function POST(request: NextRequest) {
  const supabase = createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  if (!(await rateLimit(user.id, 'quiz', 5))) {
    return NextResponse.json({ error: 'Too many requests. Please wait a minute.' }, { status: 429 })
  }

  let courseId: string, topic: string | undefined, count: number, difficulty: string, type: string
  try {
    const body = await request.json()
    courseId = body.courseId
    topic = body.topic
    count = body.count ?? 10
    difficulty = body.difficulty ?? 'medium'
    type = body.type ?? 'multiple_choice'
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 })
  }
  if (!courseId) return NextResponse.json({ error: 'courseId required' }, { status: 400 })

  // Verify course ownership (IDOR prevention)
  const { data: course } = await supabase
    .from('courses')
    .select('id, name')
    .eq('id', courseId)
    .eq('user_id', user.id)
    .single()

  if (!course) return NextResponse.json({ error: 'Course not found' }, { status: 404 })

  try {
    const questions = await generateQuizFromCourse(
      courseId, user.id, topic || '', count, difficulty, type, course.name
    )

    if (!questions || questions.length === 0) {
      return NextResponse.json({ error: 'Could not generate questions. Try a different topic.' }, { status: 422 })
    }

    // Store quiz record
    const { data: quiz } = await supabase.from('quizzes').insert({
      user_id: user.id,
      course_id: courseId,
      title: topic ? `Quiz: ${topic}` : `${course.name} Quiz`,
      question_count: questions.length,
      difficulty,
      question_types: [type],
    }).select().single()

    if (quiz) {
      await supabase.from('quiz_questions').insert(
        questions.map(q => ({
          quiz_id: quiz.id,
          question: q.question,
          type: q.type,
          options: q.options ? JSON.stringify(q.options) : null,
          correct_answer: q.correctAnswer,
          explanation: q.explanation,
          topic: q.topic,
        }))
      )
    }

    return NextResponse.json({ quiz, questions })
  } catch (e) {
    console.error('Quiz generation error:', e)
    return NextResponse.json({ error: 'Failed to generate quiz. Please try again.' }, { status: 500 })
  }
}
