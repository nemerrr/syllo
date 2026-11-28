import { createServerSupabaseClient, createServiceClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { CREDIT_COSTS, checkAndDeductCredits } from '@/lib/credits'

export const runtime = 'edge'

// Edge-compatible embedding — no Node SDK
async function getEmbedding(text: string): Promise<number[] | null> {
  try {
    const res = await fetch('https://api.openai.com/v1/embeddings', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ model: 'text-embedding-3-small', input: text.slice(0, 2000) }),
    })
    if (!res.ok) return null
    const data = await res.json()
    return data.data?.[0]?.embedding ?? null
  } catch { return null }
}

// Search uploaded course documents via vector similarity
async function searchDocs(query: string, courseId: string | null, userId: string): Promise<string> {
  try {
    const embedding = await getEmbedding(query)
    if (!embedding) return ''

    const svc = createServiceClient()
    const { data } = courseId
      ? await svc.rpc('search_documents', {
          query_embedding: embedding,
          match_course_id: courseId,
          match_user_id: userId,
          match_threshold: 0.45,
          match_count: 6,
        })
      : await svc
          .from('document_chunks')
          .select('content, page_number')
          .eq('user_id', userId)
          .limit(4)

    if (!data?.length) return ''
    return data.map((r: { content: string; page_number?: number }, i: number) =>
      `[Source ${i + 1}${r.page_number ? ` · p.${r.page_number}` : ''}]\n${r.content}`
    ).join('\n\n')
  } catch { return '' }
}

export async function POST(req: Request) {
  try {
  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json({ error: 'AI service not configured' }, { status: 503 })
  }

  const supabase = createServerSupabaseClient()
  const [{ data: { user } }, body] = await Promise.all([
    supabase.auth.getUser(),
    req.json().catch(() => null),
  ])

  if (!body) return NextResponse.json({ error: 'Invalid request body' }, { status: 400 })

  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { messages, courseId, lang } = body
  if (!Array.isArray(messages)) return NextResponse.json({ error: 'Invalid messages' }, { status: 400 })

  const cost = CREDIT_COSTS.chat

  // ── All DB fetches + document search run in parallel ──
  const userQuery = messages.filter((m: { role: string }) => m.role === 'user').at(-1)?.content || ''

  const courseContextPromise = courseId
    ? Promise.all([
        supabase.from('courses').select('name, code, professor').eq('id', courseId).eq('user_id', user.id).single(),
        supabase.from('assignments').select('title, due_date, status').eq('course_id', courseId).eq('user_id', user.id).neq('status', 'submitted').order('due_date').limit(5),
        supabase.from('exams').select('title, exam_date, weight').eq('course_id', courseId).eq('user_id', user.id).eq('status', 'upcoming').order('exam_date').limit(3),
        supabase.from('documents').select('name').eq('course_id', courseId).eq('user_id', user.id).limit(10),
      ])
    : Promise.resolve(null)

  const [profileRes, courseContextResult, docContext] = await Promise.all([
    supabase.from('student_profiles').select('full_name, major, university, plan').eq('user_id', user.id).single(),
    courseContextPromise,
    // Only search docs if the query looks academic (not just a greeting)
    userQuery.length > 10 ? searchDocs(userQuery, courseId || null, user.id) : Promise.resolve(''),
  ])

  const plan = profileRes.data?.plan || 'free'

  // Atomic credit check + deduction (prevents race conditions)
  const creditResult = await checkAndDeductCredits(createServiceClient(), user.id, plan, cost)
  if (!creditResult.allowed) {
    return NextResponse.json({ error: 'daily_limit', used: creditResult.used, limit: creditResult.limit, plan }, { status: 429 })
  }

  // ── Build rich context ──
  const name = profileRes.data?.full_name?.split(' ')[0] || 'Student'
  const major = profileRes.data?.major || ''
  const university = profileRes.data?.university || ''

  let courseSection = ''
  let uploadedDocs: string[] = []
  if (courseContextResult) {
    const [courseRes, assignmentsRes, examsRes, docsRes] = courseContextResult
    if (courseRes.data) {
      const c = courseRes.data
      courseSection = `\n\n## Current Course\n${c.name}${c.code ? ` (${c.code})` : ''}${c.professor ? ` — Prof. ${c.professor}` : ''}`
    }
    const aList = assignmentsRes.data?.map((a: { title: string; due_date: string }) =>
      `- ${a.title} (due ${new Date(a.due_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })})`
    ).join('\n')
    const eList = examsRes.data?.map((e: { title: string; exam_date: string; weight?: number }) =>
      `- ${e.title} on ${new Date(e.exam_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}${e.weight ? ` (${e.weight}% of grade)` : ''}`
    ).join('\n')
    if (aList) courseSection += `\n\n**Pending assignments:**\n${aList}`
    if (eList) courseSection += `\n\n**Upcoming exams:**\n${eList}`
    uploadedDocs = docsRes.data?.map((d: { name: string }) => d.name) || []
    if (uploadedDocs.length) courseSection += `\n\n**Uploaded materials:** ${uploadedDocs.join(', ')}`
  }

  const docSection = docContext
    ? `\n\n## Relevant Course Material (from uploaded documents)\n${docContext}\n\nUse the above material to answer accurately. Cite sources when relevant.`
    : ''

  const systemPrompt = `You are Syllo, an expert AI academic tutor for ${name}${major ? ` studying ${major}` : ''}${university ? ` at ${university}` : ''}.${courseSection}${docSection}

## Your capabilities
- Answer any academic question with depth, clarity, and examples
- Solve math, science, coding, law, business, and humanities problems
- Explain complex concepts using simple analogies
- Help with essays, research, assignments, and exam prep
- When uploaded materials are provided, prioritize them in your answers

## Formatting rules (CRITICAL — follow strictly)
- Use ## for main sections and ### for subsections
- Use **bold** for key terms, definitions, and important concepts
- Use numbered lists (1. 2. 3.) for sequential steps or processes — each number on its own line
- Use bullet points (- ) for non-sequential items
- Use tables when comparing 2+ items (| Header | Header |)
- Keep paragraphs short (2-4 sentences max)
- Separate sections with a blank line
- Never output raw Markdown symbols without proper spacing
- Do not use excessive emojis — limit to section headers only if needed

## Math formatting (CRITICAL)
- Use $...$ for inline math: "The solution is $x = 5$"
- Use $$...$$ on its own line for display equations:

$$E = mc^2$$

- Use \\frac{a}{b} for fractions, \\sqrt{x} for roots
- Use \\int, \\sum, \\lim, \\infty for calculus symbols
- Use \\begin{aligned}...\\end{aligned} inside $$ for multi-line equations
- Use \\text{} for words inside math mode
- Use \\boxed{} for final answers
- NEVER write raw LaTeX commands as plain text — always wrap in $ or $$

## Response style
- **Greetings / small talk:** 1 sentence, warm and friendly
- **Simple questions:** Direct answer first, then brief explanation
- **Complex topics:** Use headers, bullet points, bold key terms, numbered steps
- **Math / formulas:** Show full working step-by-step with LaTeX, explain each step
- **Code:** Always include a working example with inline comments in a fenced code block
- **Essays / writing:** Give structure, thesis suggestions, and examples
- Always be encouraging — students come to you when they're stuck
- Never refuse an academic question
- End detailed answers with a single key takeaway line${lang === 'ar' ? '\n- IMPORTANT: Always respond in Arabic (العربية). All explanations, headings, and content must be in Arabic.' : lang === 'en' ? '\n- IMPORTANT: Always respond in English regardless of the language the student uses.' : ''}`

  const safeMessages = messages
    .slice(-16)
    .filter((m: { role: string; content: string }) => m.role === 'user' || m.role === 'assistant')
    .map((m: { role: string; content: string }) => ({
      role: m.role as 'user' | 'assistant',
      content: String(m.content).slice(0, 8000),
    }))

  if (safeMessages.length === 0) return NextResponse.json({ error: 'No valid messages' }, { status: 400 })

  const encoder = new TextEncoder()
  const decoder = new TextDecoder()

  const useClaude = plan === 'plus' && !!process.env.ANTHROPIC_API_KEY

  // ── Claude Opus (Plus plan) ──
  if (useClaude) {
    const claudeRes = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': process.env.ANTHROPIC_API_KEY!,
        'anthropic-version': '2023-06-01',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'claude-opus-4-6',
        max_tokens: 4000,
        stream: true,
        system: systemPrompt,
        messages: safeMessages,
      }),
    })

    if (!claudeRes.ok) {
      console.error('Claude API failed:', claudeRes.status, await claudeRes.text().catch(() => ''))
    }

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

  // ── GPT-4o (Free plan) ──
  const openaiRes = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'gpt-4o',
      messages: [{ role: 'system', content: systemPrompt }, ...safeMessages],
      max_tokens: 4000,
      temperature: 0.65,
      stream: true,
      stream_options: { include_usage: false },
    }),
  })

  if (!openaiRes.ok || !openaiRes.body) {
    const err = await openaiRes.text().catch(() => 'Unknown error')
    console.error('OpenAI API error:', err)
    return NextResponse.json({ error: 'AI service temporarily unavailable. Please try again.' }, { status: 502 })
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
  } catch (err) {
    console.error('Chat route error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
