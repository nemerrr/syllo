import { createServerSupabaseClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

// Edge runtime streams instantly — no CDN buffering
export const runtime = 'edge'

export async function POST(req: Request) {
  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json({ error: 'AI service not configured' }, { status: 503 })
  }

  const supabase = createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { messages, courseId } = await req.json()

  if (!Array.isArray(messages)) {
    return NextResponse.json({ error: 'Invalid messages' }, { status: 400 })
  }

  // Get student context
  const [profileRes, coursesRes] = await Promise.all([
    supabase.from('student_profiles').select('full_name, university, major').eq('user_id', user.id).single(),
    supabase.from('courses').select('name, code, professor').eq('user_id', user.id).eq('is_active', true),
  ])

  let courseContext = ''

  if (courseId) {
    const [courseRes, assignmentsRes, examsRes] = await Promise.all([
      supabase.from('courses').select('name, code, professor').eq('id', courseId).eq('user_id', user.id).single(),
      supabase.from('assignments').select('title, due_date, status').eq('course_id', courseId).eq('user_id', user.id).neq('status', 'submitted'),
      supabase.from('exams').select('title, exam_date').eq('course_id', courseId).eq('user_id', user.id).eq('status', 'upcoming'),
    ])

    if (courseRes.data) {
      courseContext = `\nFocused course: ${courseRes.data.name} (${courseRes.data.code}) — Prof. ${courseRes.data.professor}`
    }
    const assignmentList = assignmentsRes.data?.map((a: { title: string; due_date: string }) =>
      `${a.title} (due ${new Date(a.due_date).toLocaleDateString()})`
    ).join(', ') || ''
    const examList = examsRes.data?.map((e: { title: string; exam_date: string }) =>
      `${e.title} on ${new Date(e.exam_date).toLocaleDateString()}`
    ).join(', ') || ''
    if (assignmentList) courseContext += `\nAssignments: ${assignmentList}`
    if (examList) courseContext += `\nExams: ${examList}`
  }

  const systemPrompt = `You are Syllo, an expert AI academic tutor for university students. Be helpful, encouraging, and educational.

Student: ${profileRes.data?.full_name || 'Student'}
University: ${profileRes.data?.university || 'University'}
Major: ${profileRes.data?.major || 'Not specified'}
Courses: ${coursesRes.data?.map((c: { name: string }) => c.name).join(', ') || 'None added yet'}${courseContext}

Guidelines:
- Answer clearly and educationally
- Keep responses focused and well-structured
- For study advice, consider the student's deadlines and courses
- Be encouraging but honest`

  const safeMessages = messages
    .slice(-20)
    .filter((m: { role: string; content: string }) => m.role === 'user' || m.role === 'assistant')
    .map((m: { role: string; content: string }) => ({
      role: m.role as 'user' | 'assistant',
      content: String(m.content).slice(0, 10000),
    }))

  if (safeMessages.length === 0) {
    return NextResponse.json({ error: 'No valid messages' }, { status: 400 })
  }

  // Call Anthropic API directly via fetch (Edge-compatible, no SDK needed)
  const anthropicRes = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key': process.env.ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01',
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      model: 'claude-sonnet-4-6',
      max_tokens: 2000,
      stream: true,
      system: systemPrompt,
      messages: safeMessages,
    }),
  })

  if (!anthropicRes.ok || !anthropicRes.body) {
    const err = await anthropicRes.text().catch(() => 'Unknown error')
    return NextResponse.json({ error: `Anthropic API error: ${err}` }, { status: 502 })
  }

  // Transform Anthropic's SSE format into our app's SSE format on-the-fly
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
              `data: ${JSON.stringify({ type: 'text', content: event.delta.text })}\n\n`
            ))
          } else if (event.type === 'message_stop') {
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'done' })}\n\n`))
          } else if (event.type === 'error') {
            controller.enqueue(encoder.encode(
              `data: ${JSON.stringify({ type: 'error', error: event.error?.message || 'API error' })}\n\n`
            ))
          }
        } catch {
          // ignore malformed SSE lines
        }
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
