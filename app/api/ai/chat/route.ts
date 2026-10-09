import { createServerSupabaseClient, createServiceClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { getPlanLimit, CREDIT_COSTS } from '@/lib/credits'

export const runtime = 'edge'

export async function POST(req: Request) {
  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json({ error: 'AI service not configured' }, { status: 503 })
  }

  // ── Parse body and verify auth IN PARALLEL ──
  const supabase = createServerSupabaseClient()
  const [{ data: { user } }, body] = await Promise.all([
    supabase.auth.getUser(),
    req.json(),
  ])

  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { messages, courseId } = body
  if (!Array.isArray(messages)) return NextResponse.json({ error: 'Invalid messages' }, { status: 400 })

  const today = new Date().toISOString().split('T')[0]
  const cost = CREDIT_COSTS.chat

  // ── Fetch profile+credits AND course context simultaneously ──
  const courseContextPromise = courseId
    ? Promise.all([
        supabase.from('courses').select('name, code, professor').eq('id', courseId).eq('user_id', user.id).single(),
        supabase.from('assignments').select('title, due_date').eq('course_id', courseId).eq('user_id', user.id).neq('status', 'submitted').limit(5),
        supabase.from('exams').select('title, exam_date').eq('course_id', courseId).eq('user_id', user.id).eq('status', 'upcoming').limit(3),
      ])
    : Promise.resolve(null)

  const [profileRes, creditsRes, courseContextResult] = await Promise.all([
    supabase.from('student_profiles').select('full_name, major, plan').eq('user_id', user.id).single(),
    supabase.from('daily_credits').select('credits_used').eq('user_id', user.id).eq('date', today).single(),
    courseContextPromise,
  ])

  const plan = profileRes.data?.plan || 'free'
  const limit = getPlanLimit(plan)
  const used = creditsRes.data?.credits_used || 0

  if (used + cost > limit) {
    return NextResponse.json({ error: 'daily_limit', used, limit, plan }, { status: 429 })
  }

  // Deduct credits — fire and forget, log on failure
  createServiceClient()
    .rpc('increment_daily_credits', { p_user_id: user.id, p_cost: cost })
    .then(({ error }) => { if (error) console.error('Credit deduction failed:', error) })

  // Build course context string
  let courseContext = ''
  if (courseContextResult) {
    const [courseRes, assignmentsRes, examsRes] = courseContextResult
    if (courseRes.data) {
      courseContext = `\nCourse: ${courseRes.data.name}${courseRes.data.code ? ` (${courseRes.data.code})` : ''}${courseRes.data.professor ? `, Prof. ${courseRes.data.professor}` : ''}`
    }
    const aList = assignmentsRes.data?.map((a: { title: string; due_date: string }) => `${a.title} due ${new Date(a.due_date).toLocaleDateString()}`).join(', ')
    const eList = examsRes.data?.map((e: { title: string; exam_date: string }) => `${e.title} on ${new Date(e.exam_date).toLocaleDateString()}`).join(', ')
    if (aList) courseContext += `\nAssignments: ${aList}`
    if (eList) courseContext += `\nUpcoming exams: ${eList}`
  }

  // Lean system prompt — fewer tokens = faster first response
  const name = profileRes.data?.full_name?.split(' ')[0] || 'Student'
  const major = profileRes.data?.major || ''
  const systemPrompt = `You are Syllo, an expert AI tutor for ${name}${major ? ` studying ${major}` : ''}.${courseContext}

Your goal is to give complete, accurate, and helpful answers — never cut off early.

Response rules:
- Casual/greetings: 1-2 sentences
- Concept explanations: thorough with examples, analogies, and real-world context
- Problem solving: show full step-by-step working
- Code: always include working examples with comments
- Use markdown: **bold** key terms, bullet lists, numbered steps, \`code blocks\`, and headings
- If a topic is complex, break it into sections with clear headings
- Never say "I can't help with that" for academic topics — always try
- End long answers with a one-line summary or key takeaway`

  const safeMessages = messages
    .slice(-12)
    .filter((m: { role: string; content: string }) => m.role === 'user' || m.role === 'assistant')
    .map((m: { role: string; content: string }) => ({
      role: m.role as 'user' | 'assistant',
      content: String(m.content).slice(0, 6000),
    }))

  if (safeMessages.length === 0) return NextResponse.json({ error: 'No valid messages' }, { status: 400 })

  const encoder = new TextEncoder()
  const decoder = new TextDecoder()

  const useClaude = plan === 'plus' && !!process.env.ANTHROPIC_API_KEY

  // ── Claude (Plus plan) ──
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
        max_tokens: 3000,
        stream: true,
        system: systemPrompt,
        messages: safeMessages,
      }),
    })

    if (claudeRes.ok && claudeRes.body) {
      let claudeBuf = ''
      const transformed = new TransformStream({
        transform(chunk, controller) {
          claudeBuf += decoder.decode(chunk, { stream: true })
          const lines = claudeBuf.split('\n')
          claudeBuf = lines.pop() ?? ''
          for (const line of lines) {
            if (!line.startsWith('data: ')) continue
            const payload = line.slice(6).trim()
            if (!payload || payload === '[DONE]') continue
            try {
              const event = JSON.parse(payload)
              if (event.type === 'content_block_delta' && event.delta?.type === 'text_delta' && event.delta.text) {
                controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'text', content: event.delta.text })}\n\n`))
              } else if (event.type === 'message_stop') {
                controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'done' })}\n\n`))
              }
            } catch { /* ignore */ }
          }
        },
        flush(controller) {
          if (claudeBuf.startsWith('data: ')) {
            try {
              const event = JSON.parse(claudeBuf.slice(6).trim())
              if (event.type === 'content_block_delta' && event.delta?.text) {
                controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'text', content: event.delta.text })}\n\n`))
              }
            } catch { /* ignore */ }
          }
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'done' })}\n\n`))
        },
      })
      claudeRes.body.pipeThrough(transformed)
      return new Response(transformed.readable, {
        headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache, no-transform', 'X-Accel-Buffering': 'no' },
      })
    }
  }

  // ── OpenAI (Free plan) ──
  const openaiRes = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'gpt-4o',
      messages: [{ role: 'system', content: systemPrompt }, ...safeMessages],
      max_tokens: 3000,
      temperature: 0.7,
      stream: true,
      stream_options: { include_usage: false },
    }),
  })

  if (!openaiRes.ok || !openaiRes.body) {
    const err = await openaiRes.text().catch(() => 'Unknown error')
    return NextResponse.json({ error: `AI error: ${err}` }, { status: 502 })
  }

  let openAIBuf = ''
  const transformed = new TransformStream({
    transform(chunk, controller) {
      openAIBuf += decoder.decode(chunk, { stream: true })
      const lines = openAIBuf.split('\n')
      openAIBuf = lines.pop() ?? ''
      for (const line of lines) {
        if (!line.startsWith('data: ')) continue
        const payload = line.slice(6).trim()
        if (payload === '[DONE]') {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'done' })}\n\n`))
          continue
        }
        try {
          const content = JSON.parse(payload).choices?.[0]?.delta?.content
          if (content) controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'text', content })}\n\n`))
        } catch { /* ignore */ }
      }
    },
    flush(controller) {
      // Handle any remaining buffered line
      if (openAIBuf.startsWith('data: ')) {
        const payload = openAIBuf.slice(6).trim()
        if (payload && payload !== '[DONE]') {
          try {
            const content = JSON.parse(payload).choices?.[0]?.delta?.content
            if (content) controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'text', content })}\n\n`))
          } catch { /* ignore */ }
        }
      }
      controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'done' })}\n\n`))
    },
  })

  openaiRes.body.pipeThrough(transformed)
  return new Response(transformed.readable, {
    headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache, no-transform', 'X-Accel-Buffering': 'no' },
  })
}
