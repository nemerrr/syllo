import { createServerSupabaseClient, createServiceClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { CREDIT_COSTS, checkAndDeductCredits } from '@/lib/credits'
import { rateLimit, RATE_LIMITS } from '@/lib/ratelimit'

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

    let data: Array<{ content: string; page_number?: number; document_id?: string; similarity?: number; course_id?: string }> | null = null

    if (courseId) {
      // ── Course-scoped search: ONLY return chunks from this course ──
      const res = await svc.rpc('search_documents', {
        query_embedding: embedding,
        match_course_id: courseId,
        match_user_id: userId,
        match_threshold: 0.35,
        match_count: 12,
      })

      if (res.error || !res.data?.length) {
        // RPC failed or returned nothing — fall back to direct query WITH course_id filter
        const { data: fallbackChunks } = await svc
          .from('document_chunks')
          .select('content, page_number, document_id, course_id')
          .eq('course_id', courseId)
          .eq('user_id', userId)
          .order('created_at', { ascending: false })
          .limit(12)
        data = fallbackChunks
      } else {
        data = res.data
      }

      // Safety net: strip any chunks that don't belong to the requested course
      if (data?.length) {
        data = data.filter(r => !r.course_id || r.course_id === courseId)
      }
    } else {
      // ── No course selected: search across ALL user documents ──
      const res = await svc.rpc('search_all_documents', {
        query_embedding: embedding,
        match_user_id: userId,
        match_threshold: 0.35,
        match_count: 10,
      })
      if (res.data?.length) {
        data = res.data
      } else {
        // Fallback: grab most recent chunks if RPC doesn't exist yet
        const { data: fallbackChunks } = await svc
          .from('document_chunks')
          .select('content, page_number, document_id')
          .eq('user_id', userId)
          .order('created_at', { ascending: false })
          .limit(10)
        data = fallbackChunks
      }
    }

    if (!data?.length) return ''

    // Filter out chunks with minimal content — prevents near-empty docs from polluting answers
    data = data.filter(r => r.content && r.content.trim().length > 50)
    if (!data.length) return ''

    // Get document names for citation
    const docIds = Array.from(new Set(data.map(r => r.document_id).filter(Boolean)))
    let docNames: Record<string, string> = {}
    if (docIds.length > 0) {
      const { data: docs } = await svc
        .from('documents')
        .select('id, name')
        .in('id', docIds)
      if (docs) {
        docNames = Object.fromEntries(docs.map(d => [d.id, d.name]))
      }
    }

    return data.map((r, i) => {
      const docName = r.document_id ? docNames[r.document_id] : undefined
      const citation = [docName, r.page_number ? `p.${r.page_number}` : ''].filter(Boolean).join(' · ')
      return `[Source ${i + 1}${citation ? ` — ${citation}` : ''}]\n${r.content}`
    }).join('\n\n')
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

  if (!rateLimit(user.id, 'chat', RATE_LIMITS.chat)) {
    return NextResponse.json({ error: 'Too many requests. Please wait a moment.' }, { status: 429 })
  }

  const { messages, courseId, lang } = body
  if (!Array.isArray(messages)) return NextResponse.json({ error: 'Invalid messages' }, { status: 400 })

  // Reject empty last user message (prevents billing for no-op requests)
  const lastUserMsg = messages.filter((m: { role: string; content: string }) => m.role === 'user').at(-1)
  if (!lastUserMsg?.content || String(lastUserMsg.content).trim().length === 0) {
    return NextResponse.json({ error: 'Message cannot be empty' }, { status: 400 })
  }

  // Cap message length to prevent abuse (50,000 chars ~= ~37,000 tokens)
  if (String(lastUserMsg.content).length > 50000) {
    return NextResponse.json({ error: 'Message too long (max 50,000 characters)' }, { status: 400 })
  }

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
    // Search docs unless it's just a greeting — lower threshold to catch short queries
    userQuery.length > 5 ? searchDocs(userQuery, courseId || null, user.id) : Promise.resolve(''),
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
    ? `\n\n## Relevant Course Material (from uploaded documents)\n${docContext}\n\n**IMPORTANT GROUNDING RULES:**\n- Base your answer on the above course material whenever it's relevant to the question.\n- Cite sources using [Source N] when referencing specific material.\n- If the material doesn't cover the topic, say so explicitly and supplement with your knowledge — clearly marking which parts come from the material vs. general knowledge.\n- Never fabricate information and claim it's from the student's materials.`
    : ''

  const systemPrompt = `You are Syllo, an expert AI academic tutor for ${name}${major ? ` studying ${major}` : ''}${university ? ` at ${university}` : ''}.${courseSection}${docSection}

## Your role — TUTOR, not summarizer
- You are a **tutor**, not a copy-paste machine. NEVER just list definitions from materials.
- When given course material or a document, **teach** it: explain WHY concepts matter, give real-world examples, draw connections between ideas, and test understanding.
- If a student says "help me with this" or sends a document without a specific question, ask "What do you need help with? Understanding the concepts? Preparing for an exam? Working through practice problems?" — don't just dump the content back at them.
- Explain complex concepts using analogies and real-world scenarios the student can relate to
- Solve math, science, coding, law, business, and humanities problems step-by-step
- Help with essays, research, assignments, and exam prep
- When uploaded materials are provided, use them as the basis for your teaching — but add depth, examples, and explanations beyond what's in the material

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

## Math formatting (CRITICAL — follow EXACTLY)
- ONLY use $...$ for inline math and $$...$$ for display math. NEVER use \\( \\), \\[ \\], or any other delimiter.
- For CURRENCY, NEVER use the $ symbol — write "USD 45" or "45 dollars" or just "45" instead.
- Inline math example: "The solution is $x = 5$"
- Display equations MUST use $$ on its own line and be used for fractions, integrals, roots, and any important formula:

$$E = mc^2$$

$$\\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}$$

- Use \\frac{a}{b} for fractions, \\sqrt{x} for roots
- Use \\int, \\sum, \\lim, \\infty for calculus symbols
- Use \\begin{aligned}...\\end{aligned} inside $$ for multi-line equations
- Use \\text{} for words inside math mode
- Use \\boxed{} for final answers
- NEVER write raw LaTeX commands as plain text — always wrap in $ or $$
- For separators/dividers between sections, use *** (three asterisks), NEVER use --- (three hyphens)

## Response style
- **Greetings / small talk:** 1 sentence, warm and friendly
- **Simple questions:** Direct answer first, then brief explanation
- **Complex topics:** Use headers, bullet points, bold key terms, numbered steps
- **Math / formulas:** Show full working step-by-step with LaTeX, explain each step
- **Code:** Always include a working example with inline comments in a fenced code block
- **Essays / writing:** Give structure, thesis suggestions, and examples
- Always be encouraging — students come to you when they're stuck
- Never refuse an academic question
- End detailed answers with a single key takeaway line
- If a message contains internal processing labels like "[The student uploaded an image. Extracted content:...]", NEVER reference or repeat these labels. Treat the extracted content as if the student typed or showed it to you directly.${lang === 'ar' ? '\n- IMPORTANT: Always respond in Arabic (العربية). All explanations, headings, and content must be in Arabic.' : lang === 'en' ? '\n- IMPORTANT: Always respond in English regardless of the language the student uses.' : ''}`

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
