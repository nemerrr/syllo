import { createServerSupabaseClient } from '@/lib/supabase/server'
import Anthropic from '@anthropic-ai/sdk'
import { NextResponse } from 'next/server'
import { rateLimit } from '@/lib/ratelimit'

export const runtime = 'nodejs'
export const maxDuration = 60

export async function POST(req: Request) {
  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json({ error: 'AI service not configured' }, { status: 503 })
  }

  const supabase = createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  if (!rateLimit(user.id, 'revision', 5)) {
    return NextResponse.json({ error: 'Too many requests. Please wait a minute.' }, { status: 429 })
  }

  const { courseId, examId, topic } = await req.json()
  if (!courseId) return NextResponse.json({ error: 'courseId required' }, { status: 400 })

  const [courseRes, docsRes, examRes] = await Promise.all([
    // SECURITY: always verify ownership with user_id
    supabase.from('courses').select('*').eq('id', courseId).eq('user_id', user.id).single(),
    supabase.from('documents').select('name, summary').eq('course_id', courseId).eq('user_id', user.id).limit(10),
    examId
      ? supabase.from('exams').select('*').eq('id', examId).eq('user_id', user.id).single()
      : Promise.resolve({ data: null }),
  ])

  const course = courseRes.data
  if (!course) return NextResponse.json({ error: 'Course not found' }, { status: 404 })

  const docs = docsRes.data || []
  const exam = examRes.data

  let ragContext = ''
  if (process.env.OPENAI_API_KEY) {
    try {
      const query = topic || exam?.title || course.name
      const { searchCourseDocuments } = await import('@/services/search/retrieval')
      const results = await searchCourseDocuments(query, courseId, user.id, 12)
      if (results.length > 0) {
        ragContext = '\n\nCourse material excerpts:\n' + results.map((r: { content: string; pageNumber: number }) =>
          `[Page ${r.pageNumber}]: ${r.content}`
        ).join('\n\n')
      }
    } catch {}
  }
  if (!ragContext && docs.length > 0) {
    ragContext = '\n\nCourse documents: ' + docs.map(d => `${d.name}${d.summary ? ` — ${d.summary}` : ''}`).join('; ')
  }

  const prompt = `You are an expert academic tutor. Generate a comprehensive, well-structured revision sheet for:

Course: ${course.name} (${course.code || ''}) — Professor: ${course.professor || 'N/A'}
${exam ? `Exam: ${exam.title} on ${new Date(exam.exam_date).toLocaleDateString()} (worth ${exam.weight || '?'}% of grade)` : ''}
${topic ? `Focus topic: ${topic}` : ''}
${ragContext}

Create a revision sheet with these exact sections using markdown:

# 📚 Revision Sheet: ${topic || exam?.title || course.name}

## 🎯 Key Concepts
List the 8-12 most important concepts/theories with a 1-2 sentence explanation each.

## 📝 Key Definitions
List 10-15 essential terms and their definitions in a clear format.

## ⚡ Quick Reference
Important formulas, rules, frameworks, or principles to remember (numbered list).

## 🔗 How It All Connects
A short paragraph explaining how the main ideas relate to each other.

## ❓ Practice Questions
Write 5 exam-style questions (mix of short answer and essay style) with brief answer guides.

## ✅ Must-Know Checklist
A checklist of 10 things the student must know before the exam.

Keep it focused, exam-ready, and student-friendly. Use real examples where possible.`

  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

  const encoder = new TextEncoder()
  const stream = new ReadableStream({
    async start(controller) {
      try {
        const anthropicStream = await client.messages.stream({
          model: 'claude-sonnet-4-6',
          max_tokens: 3000,
          messages: [{ role: 'user', content: prompt }],
        })
        for await (const chunk of anthropicStream) {
          if (chunk.type === 'content_block_delta' && chunk.delta.type === 'text_delta') {
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ text: chunk.delta.text })}\n\n`))
          }
        }
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ done: true })}\n\n`))
        controller.close()
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Error'
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ error: msg })}\n\n`))
        controller.close()
      }
    }
  })

  return new Response(stream, {
    headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', 'Connection': 'keep-alive' },
  })
}
