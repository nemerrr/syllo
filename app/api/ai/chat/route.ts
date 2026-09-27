import { createServerSupabaseClient } from '@/lib/supabase/server'
import { createClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'
import { getPlanLimit, CREDIT_COSTS } from '@/lib/credits'

export const runtime = 'edge'

function serviceClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )
}

export async function POST(req: Request) {
  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json({ error: 'AI service not configured' }, { status: 503 })
  }

  const supabase = createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { messages, courseId } = await req.json()
  if (!Array.isArray(messages)) return NextResponse.json({ error: 'Invalid messages' }, { status: 400 })

  const today = new Date().toISOString().split('T')[0]
  const cost = CREDIT_COSTS.chat

  // Load profile, credits, and courses in parallel
  const [profileRes, creditsRes, coursesRes] = await Promise.all([
    supabase.from('student_profiles').select('full_name, university, major, plan').eq('user_id', user.id).single(),
    supabase.from('daily_credits').select('credits_used').eq('user_id', user.id).eq('date', today).single(),
    supabase.from('courses').select('name').eq('user_id', user.id).eq('is_active', true),
  ])

  const plan = profileRes.data?.plan || 'free'
  const limit = getPlanLimit(plan)
  const used = creditsRes.data?.credits_used || 0

  if (used + cost > limit) {
    return NextResponse.json({
      error: 'daily_limit',
      used,
      limit,
      plan,
    }, { status: 429 })
  }

  // Deduct credits (fire and forget — don't block the stream)
  serviceClient().rpc('increment_daily_credits', { p_user_id: user.id, p_cost: cost }).then(() => {})

  // Course context
  let courseContext = ''
  if (courseId) {
    const [courseRes, assignmentsRes, examsRes] = await Promise.all([
      supabase.from('courses').select('name, code, professor').eq('id', courseId).eq('user_id', user.id).single(),
      supabase.from('assignments').select('title, due_date').eq('course_id', courseId).eq('user_id', user.id).neq('status', 'submitted'),
      supabase.from('exams').select('title, exam_date').eq('course_id', courseId).eq('user_id', user.id).eq('status', 'upcoming'),
    ])
    if (courseRes.data) courseContext += `\nCurrent course: ${courseRes.data.name} (${courseRes.data.code}), Prof. ${courseRes.data.professor}`
    const aList = assignmentsRes.data?.map((a: { title: string; due_date: string }) => `${a.title} due ${new Date(a.due_date).toLocaleDateString()}`).join(', ')
    const eList = examsRes.data?.map((e: { title: string; exam_date: string }) => `${e.title} on ${new Date(e.exam_date).toLocaleDateString()}`).join(', ')
    if (aList) courseContext += `\nAssignments: ${aList}`
    if (eList) courseContext += `\nExams: ${eList}`
  }

  const systemPrompt = `You are Syllo, a friendly and knowledgeable AI tutor for university students. You give clear, well-structured answers.

Student: ${profileRes.data?.full_name || 'Student'} | University: ${profileRes.data?.university || 'N/A'} | Major: ${profileRes.data?.major || 'N/A'}
Courses: ${coursesRes.data?.map((c: { name: string }) => c.name).join(', ') || 'None'}${courseContext}

Rules:
- For greetings/casual messages: reply naturally and briefly (1-2 sentences max)
- For academic questions: give structured, educational answers with examples
- Use markdown formatting (bold, lists, headings) for academic content
- Be encouraging and clear`

  const safeMessages = messages
    .slice(-20)
    .filter((m: { role: string; content: string }) => m.role === 'user' || m.role === 'assistant')
    .map((m: { role: string; content: string }) => ({
      role: m.role as 'user' | 'assistant',
      content: String(m.content).slice(0, 8000),
    }))

  if (safeMessages.length === 0) return NextResponse.json({ error: 'No valid messages' }, { status: 400 })

  const encoder = new TextEncoder()
  const decoder = new TextDecoder()

  const useClaude = plan === 'plus' && !!process.env.ANTHROPIC_API_KEY

  // Claude streaming (Plus plan)
  if (useClaude) {
    const claudeRes = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': process.env.ANTHROPIC_API_KEY!,
        'anthropic-version': '2023-06-01',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 2048,
        stream: true,
        system: systemPrompt,
        messages: safeMessages,
      }),
    })

    if (!claudeRes.ok || !claudeRes.body) {
      // Fallback to Groq if Claude fails
    } else {
      const transformed = new TransformStream({
        transform(chunk, controller) {
          const text = decoder.decode(chunk, { stream: true })
          for (const line of text.split('\n')) {
            if (!line.startsWith('data: ')) continue
            const payload = line.slice(6).trim()
            if (payload === '[DONE]' || payload === '') continue
            try {
              const event = JSON.parse(payload)
              if (event.type === 'content_block_delta' && event.delta?.type === 'text_delta') {
                const content = event.delta.text
                if (content) controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'text', content })}\n\n`))
              } else if (event.type === 'message_stop') {
                controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'done' })}\n\n`))
              }
            } catch { /* ignore */ }
          }
        },
      })

      claudeRes.body.pipeThrough(transformed)
      return new Response(transformed.readable, {
        headers: {
          'Content-Type': 'text/event-stream',
          'Cache-Control': 'no-cache, no-transform',
          'X-Accel-Buffering': 'no',
        },
      })
    }
  }

  // OpenAI streaming
  const openaiRes = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      messages: [{ role: 'system', content: systemPrompt }, ...safeMessages],
      max_tokens: 1200,
      stream: true,
    }),
  })

  if (!openaiRes.ok || !openaiRes.body) {
    const err = await openaiRes.text().catch(() => 'Unknown error')
    return NextResponse.json({ error: `AI error: ${err}` }, { status: 502 })
  }

  const transformed = new TransformStream({
    transform(chunk, controller) {
      const text = decoder.decode(chunk, { stream: true })
      for (const line of text.split('\n')) {
        if (!line.startsWith('data: ')) continue
        const payload = line.slice(6).trim()
        if (payload === '[DONE]') {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'done' })}\n\n`))
          continue
        }
        try {
          const event = JSON.parse(payload)
          const content = event.choices?.[0]?.delta?.content
          if (content) controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'text', content })}\n\n`))
        } catch { /* ignore */ }
      }
    },
  })

  openaiRes.body.pipeThrough(transformed)

  return new Response(transformed.readable, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      'X-Accel-Buffering': 'no',
    },
  })
}
