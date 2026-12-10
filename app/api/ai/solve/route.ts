import { createServerSupabaseClient, createServiceClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { CREDIT_COSTS, checkAndDeductCredits } from '@/lib/credits'
import { rateLimit, RATE_LIMITS } from '@/lib/ratelimit'

export const runtime = 'edge'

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

  if (!rateLimit(user.id, 'solve', RATE_LIMITS.solve)) {
    return NextResponse.json({ error: 'Too many requests. Please wait a moment.' }, { status: 429 })
  }

  const { problem, imageBase64, mimeType, mode } = body
  if (!problem && !imageBase64) {
    return NextResponse.json({ error: 'No problem provided' }, { status: 400 })
  }

  // Cap base64 image at ~10 MB
  if (imageBase64 && (typeof imageBase64 !== 'string' || imageBase64.length > 14_000_000)) {
    return NextResponse.json({ error: 'Image too large (max ~10 MB)' }, { status: 413 })
  }

  // ── Credit check ──
  const cost = mode === 'teaching' ? CREDIT_COSTS.teaching_solve : CREDIT_COSTS.quick_solve

  const profileRes = await supabase.from('student_profiles').select('plan').eq('user_id', user.id).single()

  const plan = profileRes.data?.plan || 'free'

  // Atomic credit check + deduction (prevents race conditions)
  const creditResult = await checkAndDeductCredits(createServiceClient(), user.id, plan, cost)
  if (!creditResult.allowed) {
    return NextResponse.json({ error: 'daily_limit', used: creditResult.used, limit: creditResult.limit, plan }, { status: 429 })
  }

  const systemPrompt = `You are an expert math and science tutor solving problems step by step on a whiteboard.

## CRITICAL FORMATTING RULES

Structure EVERY solution EXACTLY like this:

1. Start with a title line: ## Problem
   Restate the problem clearly.

2. Then solve step by step. Each step MUST follow this pattern:
   ### Step N: [Step Title]
   [Explanation of what we're doing and why]

   $$[LaTeX math equation]$$

   [Brief explanation of the result]

3. End with:
   ### Final Answer
   $$\\boxed{[answer in LaTeX]}$$

   **Key Insight:** [One sentence explaining the core concept]

## MATH FORMATTING
- For CURRENCY, NEVER use the $ symbol — write "USD 45" or "45 dollars" instead. The $ character is reserved for LaTeX math and will break currency display.
- Use $...$ for inline math (e.g., $x = 5$)
- Use $$...$$ for display math on its own line
- Use \\frac{a}{b} for fractions
- Use \\sqrt{x} for square roots
- Use \\int, \\sum, \\lim for calculus
- Use \\begin{align} ... \\end{align} for multi-line equations
- Use \\boxed{} for the final answer
- Use \\text{} for text inside math
- Always show your work — never skip steps

## GRAPH INSTRUCTIONS
If the problem involves a function or equation that can be graphed, include a graph block:
\`\`\`graph
{"type":"function","equations":["x^2 - 3","sqrt(x+3)"],"xRange":[-6,6],"yRange":[-4,4],"title":"Graph of functions"}
\`\`\`

## STYLE
- Be clear and educational
- Explain WHY each step is taken, not just what
- Use encouraging language
- Make it feel like a real tutor writing on a whiteboard`

  const userContent: Array<{ type: string; text?: string; image_url?: { url: string; detail: string } }> = []

  if (imageBase64) {
    userContent.push({
      type: 'image_url',
      image_url: { url: `data:${mimeType || 'image/jpeg'};base64,${imageBase64}`, detail: 'high' },
    })
    userContent.push({
      type: 'text',
      text: problem
        ? `Solve this problem step by step with full working:\n${problem}`
        : 'Read the problem in this image and solve it step by step with full working. Show all steps clearly.',
    })
  } else {
    userContent.push({
      type: 'text',
      text: `Solve this problem step by step with full working:\n\n${problem}`,
    })
  }

  const openaiRes = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'gpt-4o',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userContent },
      ],
      max_tokens: 4000,
      temperature: 0.3,
      stream: true,
      stream_options: { include_usage: false },
    }),
  })

  if (!openaiRes.ok || !openaiRes.body) {
    const err = await openaiRes.text().catch(() => 'Unknown error')
    console.error('OpenAI API error (solve):', err)
    return NextResponse.json({ error: 'AI service temporarily unavailable. Please try again.' }, { status: 502 })
  }

  const encoder = new TextEncoder()
  const decoder = new TextDecoder()
  let buffer = ''
  let sentDone = false

  const transformed = new TransformStream({
    transform(chunk, controller) {
      buffer += decoder.decode(chunk, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop() ?? ''
      for (const line of lines) {
        if (!line.startsWith('data: ')) continue
        const payload = line.slice(6).trim()
        if (payload === '[DONE]') {
          if (!sentDone) {
            sentDone = true
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'done' })}\n\n`))
          }
          continue
        }
        try {
          const content = JSON.parse(payload).choices?.[0]?.delta?.content
          if (content) {
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'text', content })}\n\n`))
          }
        } catch { /* ignore */ }
      }
    },
    flush(controller) {
      if (buffer.startsWith('data: ')) {
        const payload = buffer.slice(6).trim()
        if (payload && payload !== '[DONE]') {
          try {
            const content = JSON.parse(payload).choices?.[0]?.delta?.content
            if (content) {
              controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'text', content })}\n\n`))
            }
          } catch { /* ignore */ }
        }
      }
      if (!sentDone) {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'done' })}\n\n`))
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
  } catch (err) {
    console.error('Solve route error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
