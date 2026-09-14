import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { generateQuizFromCourse } from '@/services/quiz/generator'

export async function POST(request: NextRequest) {
  try {
    const supabase = createServerSupabaseClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { courseId, topic, count = 10, difficulty = 'medium', type = 'multiple_choice' } = await request.json()
    if (!courseId) return NextResponse.json({ error: 'courseId required' }, { status: 400 })

    const questions = await generateQuizFromCourse(courseId, user.id, topic || '', count, difficulty, type)

    // Store quiz
    const { data: quiz } = await supabase.from('quizzes').insert({
      user_id: user.id,
      course_id: courseId,
      title: topic ? `Quiz: ${topic}` : 'Auto-generated Quiz',
      question_count: questions.length,
      difficulty,
      question_types: [type],
    }).select().single()

    if (quiz && questions.length > 0) {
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
    console.error('Quiz error:', e)
    return NextResponse.json({ error: 'Failed to generate quiz' }, { status: 500 })
  }
}
