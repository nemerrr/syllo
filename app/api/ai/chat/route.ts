import { createServerSupabaseClient } from '@/lib/supabase/server'
import Anthropic from '@anthropic-ai/sdk'
import { NextResponse } from 'next/server'

export const runtime = 'nodejs'
export const maxDuration = 60

export async function POST(req: Request) {
  const supabase = createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { messages, courseId } = await req.json()

  // Get student context
  const [profileRes, coursesRes] = await Promise.all([
    supabase.from('student_profiles').select('*').eq('user_id', user.id).single(),
    supabase.from('courses').select('name, code, professor').eq('user_id', user.id).eq('is_active', true),
  ])

  let courseContext = ''
  let ragContext = ''

  if (courseId) {
    const [courseRes, assignmentsRes, examsRes] = await Promise.all([
      supabase.from('courses').select('*').eq('id', courseId).single(),
      supabase.from('assignments').select('title, due_date, status').eq('course_id', courseId).neq('status', 'submitted'),
      supabase.from('exams').select('title, exam_date').eq('course_id', courseId).eq('status', 'upcoming'),
    ])

    if (courseRes.data) {
      courseContext = `Current course: ${courseRes.data.name} (${courseRes.data.code}) — Prof. ${courseRes.data.professor}`
    }

    // Search relevant documents if OpenAI available
    if (process.env.OPENAI_API_KEY && messages.length > 0) {
      try {
        const lastUserMessage = [...messages].reverse().find((m: { role: string; content: string }) => m.role === 'user')
        if (lastUserMessage) {
          const { searchCourseDocuments } = await import('@/services/search/retrieval')
          const results = await searchCourseDocuments(lastUserMessage.content, courseId, user.id, 5)
          if (results.length > 0) {
            ragContext = '\n\nRelevant course materials:\n' + results.map((r: { pageNumber: number; content: string }) =>
              `[Page ${r.pageNumber}]: ${r.content}`
            ).join('\n\n')
          }
        }
      } catch {}
    }

    const assignmentContext = assignmentsRes.data?.map((a: { title: string; due_date: string; status: string }) =>
      `${a.title} (due ${new Date(a.due_date).toLocaleDateString()}, ${a.status})`
    ).join(', ') || ''

    const examContext = examsRes.data?.map((e: { title: string; exam_date: string }) =>
      `${e.title} on ${new Date(e.exam_date).toLocaleDateString()}`
    ).join(', ') || ''

    if (assignmentContext) courseContext += `\nAssignments: ${assignmentContext}`
    if (examContext) courseContext += `\nExams: ${examContext}`
  }

  const systemPrompt = `You are Acadex, an expert AI academic tutor for university students. You are helpful, encouraging, and deeply knowledgeable.

Student: ${profileRes.data?.full_name || 'Student'}
University: ${profileRes.data?.university || 'University'}
Major: ${profileRes.data?.major || 'Not specified'}
Courses: ${coursesRes.data?.map((c: { name: string }) => c.name).join(', ') || 'None added yet'}
${courseContext ? `\n${courseContext}` : ''}
${ragContext}

Guidelines:
- Answer questions clearly and educationally
- When using uploaded course materials, cite them: "According to [document name]..."
- When using general knowledge, say "Based on general knowledge..."
- For study advice, consider the student's deadlines and courses
- Be encouraging but honest
- Keep responses focused and well-structured`

  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json({ error: 'AI service not configured' }, { status: 503 })
  }

  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

  const encoder = new TextEncoder()
  const stream = new ReadableStream({
    async start(controller) {
      try {
        const anthropicStream = await client.messages.stream({
          model: 'claude-sonnet-4-6',
          max_tokens: 2000,
          system: systemPrompt,
          messages: messages.slice(-20).map((m: { role: string; content: string }) => ({
            role: m.role as 'user' | 'assistant',
            content: m.content,
          })),
        })

        for await (const chunk of anthropicStream) {
          if (chunk.type === 'content_block_delta' && chunk.delta.type === 'text_delta') {
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'text', content: chunk.delta.text })}\n\n`))
          }
        }

        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'done' })}\n\n`))
        controller.close()
      } catch (error: unknown) {
        const msg = error instanceof Error ? error.message : 'Unknown error'
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'error', error: msg })}\n\n`))
        controller.close()
      }
    }
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    },
  })
}
