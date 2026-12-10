import { createServerSupabaseClient, createServiceClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { checkAndDeductCredits, CREDIT_COSTS } from '@/lib/credits'
import { rateLimit, RATE_LIMITS } from '@/lib/ratelimit'

export const runtime = 'edge'

export async function POST(req: Request) {
  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json({ error: 'AI service not configured' }, { status: 503 })
  }

  try {
    const supabase = createServerSupabaseClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    if (!rateLimit(user.id, 'revision', RATE_LIMITS.revision)) {
      return NextResponse.json({ error: 'Too many requests. Please wait a moment.' }, { status: 429 })
    }

    // Validate body BEFORE deducting credits
    let courseId: string, examId: string | undefined, topic: string | undefined
    try {
      const body = await req.json()
      courseId = body.courseId
      examId = body.examId
      topic = body.topic
    } catch {
      return NextResponse.json({ error: 'Invalid request body' }, { status: 400 })
    }
    if (!courseId) return NextResponse.json({ error: 'courseId required' }, { status: 400 })

    // Atomic credit check + deduction
    const { data: profile } = await supabase.from('student_profiles').select('plan').eq('user_id', user.id).single()
    const plan = profile?.plan || 'free'
    const result = await checkAndDeductCredits(createServiceClient(), user.id, plan, CREDIT_COSTS.revision)
    if (!result.allowed) {
      return NextResponse.json({ error: 'daily_limit', used: result.used, limit: result.limit, plan }, { status: 429 })
    }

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

    let docContext = ''
    if (docs.length > 0) {
      docContext = '\n\nUploaded course materials: ' + docs.map((d: { name: string; summary?: string }) =>
        `${d.name}${d.summary ? ` — ${d.summary}` : ''}`
      ).join('; ')
    }

    const prompt = `You are an expert academic tutor. Generate a comprehensive, well-structured revision sheet.

Course: ${course.name} (${course.code || ''}) — Professor: ${course.professor || 'N/A'}
${exam ? `Exam: ${(exam as { title: string; exam_date: string; weight?: number }).title} on ${new Date((exam as { exam_date: string }).exam_date).toLocaleDateString()} (worth ${(exam as { weight?: number }).weight || '?'}% of grade)` : ''}
${topic ? `Focus topic: ${topic}` : ''}${docContext}

## Formatting rules (CRITICAL — follow exactly)
- Use proper Markdown: ## for sections, ### for subsections, **bold** for key terms
- EVERY numbered item or bullet point MUST be on its own line with a blank line before it
- Write formulas using LaTeX: $...$ for inline math, $$...$$ for display math
- Use tables (| Col | Col |) when comparing items
- Keep paragraphs short and scannable
- Do not use excessive emojis — one per section header at most
- NEVER put multiple numbered items in the same paragraph — each must be a separate line

Create a revision sheet with these exact sections:

## Key Concepts

List the 8-12 most important concepts. Each concept on its own numbered line:

1. **Term** — explanation

2. **Term** — explanation

(one concept per line, blank line between each)

## Key Definitions

List 10-15 essential terms. Each on its own bullet point:

- **Term** — definition

- **Term** — definition

## Quick Reference

Important formulas (in LaTeX), rules, or principles. Each on its own numbered line:

1. Rule or formula

2. Rule or formula

## How It All Connects
A short paragraph explaining how the main ideas relate to each other.

## Practice Questions
Write 5 exam-style questions, each on its own numbered line with brief answer guides.

## Must-Know Checklist
A checklist of 10 items, each on its own line with a checkbox:
- [ ] Item 1
- [ ] Item 2

Keep it focused, exam-ready, and student-friendly. Use real examples where possible.`

    const openaiRes = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o',
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 4500,
        temperature: 0.6,
        stream: true,
      }),
    })

    if (!openaiRes.ok || !openaiRes.body) {
      const err = await openaiRes.text().catch(() => 'Unknown error')
      console.error('OpenAI API error (revision):', err)
      return NextResponse.json({ error: 'AI service temporarily unavailable. Please try again.' }, { status: 502 })
    }

    const encoder = new TextEncoder()
    const decoder = new TextDecoder()

    let revBuf = ''
    const transformed = new TransformStream({
      transform(chunk, controller) {
        revBuf += decoder.decode(chunk, { stream: true })
        const lines = revBuf.split('\n')
        revBuf = lines.pop() ?? ''
        for (const line of lines) {
          if (!line.startsWith('data: ')) continue
          const payload = line.slice(6).trim()
          if (payload === '[DONE]') {
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'done' })}\n\n`))
            continue
          }
          try {
            const content = JSON.parse(payload).choices?.[0]?.delta?.content
            if (content) controller.enqueue(encoder.encode(`data: ${JSON.stringify({ text: content })}\n\n`))
          } catch { /* ignore */ }
        }
      },
      flush(controller) {
        if (revBuf.startsWith('data: ')) {
          const payload = revBuf.slice(6).trim()
          if (payload && payload !== '[DONE]') {
            try {
              const content = JSON.parse(payload).choices?.[0]?.delta?.content
              if (content) controller.enqueue(encoder.encode(`data: ${JSON.stringify({ text: content })}\n\n`))
            } catch { /* ignore */ }
          }
        }
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'done' })}\n\n`))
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
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
