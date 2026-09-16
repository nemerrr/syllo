import { createServerSupabaseClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export const runtime = 'edge'

export async function POST(req: Request) {
  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json({ error: 'AI service not configured' }, { status: 503 })
  }

  const supabase = createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { courseId, examId, topic } = await req.json()
  if (!courseId) return NextResponse.json({ error: 'courseId required' }, { status: 400 })

  const [courseRes, docsRes, examRes] = await Promise.all([
    supabase.from('courses').select('name, code, professor').eq('id', courseId).eq('user_id', user.id).single(),
    supabase.from('documents').select('name, summary').eq('course_id', courseId).eq('user_id', user.id).limit(10),
    examId
      ? supabase.from('exams').select('title, exam_date, weight').eq('id', examId).eq('user_id', user.id).single()
      : Promise.resolve({ data: null }),
  ])

  const course = courseRes.data
  if (!course) return NextResponse.json({ error: 'Course not found' }, { status: 404 })

  const docs = docsRes.data || []
  const exam = examRes.data

  // Build context from document summaries (no vector search on Edge)
  let docContext = ''
  if (docs.length > 0) {
    docContext = '\n\nUploaded course materials: ' + docs.map(d =>
      `${d.name}${d.summary ? ` — ${d.summary}` : ''}`
    ).join('; ')
  }

  const prompt = `You are an expert academic tutor. Generate a comprehensive, well-structured revision sheet.

Course: ${course.name} (${course.code || ''}) — Professor: ${course.professor || 'N/A'}
${exam ? `Exam: ${exam.title} on ${new Date(exam.exam_date).toLocaleDateString()} (worth ${exam.weight || '?'}% of grade)` : ''}
${topic ? `Focus topic: ${topic}` : ''}${docContext}

Create a revision sheet with these exact sections using markdown:

# 📚 Revision Sheet: ${topic || exam?.title || course.name}

## 🎯 Key Concepts
List the 8-12 most important concepts/theories with a 1-2 sentence explanation each.

## 📝 Key Definitions
List 10-15 essential terms and their definitions.

## ⚡ Quick Reference
Important formulas, rules, frameworks, or principles to remember (numbered list).

## 🔗 How It All Connects
A short paragraph explaining how the main ideas relate to each other.

## ❓ Practice Questions
Write 5 exam-style questions with brief answer guides.

## ✅ Must-Know Checklist
A checklist of 10 things the student must know before the exam.

Keep it focused, exam-ready, and student-friendly. Use real examples where possible.`

  const anthropicRes = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key': process.env.ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01',
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      model: 'claude-sonnet-4-6',
      max_tokens: 3000,
      stream: true,
      messages: [{ role: 'user', content: prompt }],
    }),
  })

  if (!anthropicRes.ok || !anthropicRes.body) {
    return NextResponse.json({ error: 'AI request failed' }, { status: 502 })
  }

  const encoder = new TextEncoder()
  const decoder = new TextDecoder()

  const transformed = new TransformStream({
    transform(chunk, controller) {
      const text = decoder.decode(chunk, { stream: true })
      for (const line of text.split('\n')) {
        if (!line.startsWith('data: ')) continue
        const payload = line.slice(6).trim()
        if (payload === '[DONE]') continue
        try {
          const event = JSON.parse(payload)
          if (event.type === 'content_block_delta' && event.delta?.type === 'text_delta') {
            controller.enqueue(encoder.encode(
              `data: ${JSON.stringify({ text: event.delta.text })}\n\n`
            ))
          } else if (event.type === 'message_stop') {
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ done: true })}\n\n`))
          } else if (event.type === 'error') {
            controller.enqueue(encoder.encode(
              `data: ${JSON.stringify({ error: event.error?.message || 'API error' })}\n\n`
            ))
          }
        } catch {}
      }
    },
  })

  anthropicRes.body.pipeThrough(transformed)

  return new Response(transformed.readable, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      'X-Accel-Buffering': 'no',
    },
  })
}
