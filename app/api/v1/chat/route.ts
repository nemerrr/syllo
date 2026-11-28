import { NextResponse } from 'next/server'
import { validateApiKey } from '@/lib/api/validate-key'

export const runtime = 'edge'

/**
 * POST /api/v1/chat
 *
 * AI tutoring chat powered by GPT-4o via OpenAI.
 *
 * Headers:
 *   Authorization: Bearer syllo_live_...
 *   Content-Type: application/json
 *
 * Body:
 *   {
 *     messages: [{ role: "user" | "assistant", content: string }],
 *     subject?: string,     // e.g. "Calculus", "History"
 *     stream?: boolean      // default true
 *   }
 *
 * Response (stream=true): text/event-stream
 *   data: {"type":"text","content":"..."}\n\n
 *   data: {"type":"done"}\n\n
 *
 * Response (stream=false): application/json
 *   { "reply": "..." }
 */
export async function POST(req: Request) {
  try {
  const auth = await validateApiKey(req.headers.get('authorization'))
  if (!auth.valid) {
    return NextResponse.json({ error: auth.error }, { status: auth.status })
  }

  let body: { messages?: unknown; subject?: string; stream?: boolean }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const { messages, subject, stream = true } = body

  if (!Array.isArray(messages) || messages.length === 0) {
    return NextResponse.json({ error: '`messages` must be a non-empty array' }, { status: 400 })
  }

  const safeMessages = (messages as { role: string; content: string }[])
    .slice(-20)
    .filter(m => m.role === 'user' || m.role === 'assistant')
    .map(m => ({ role: m.role as 'user' | 'assistant', content: String(m.content).slice(0, 8000) }))

  if (safeMessages.length === 0) {
    return NextResponse.json({ error: 'No valid messages after filtering' }, { status: 400 })
  }

  const systemPrompt = `You are Syllo, an expert AI academic tutor. Be clear, structured, and educational.${
    subject ? `\nSubject focus: ${subject}` : ''
  }
Help students understand concepts deeply. Use examples, analogies, and step-by-step explanations.`

  const groqRes = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      messages: [{ role: 'system', content: systemPrompt }, ...safeMessages],
      max_tokens: 1200,
      stream,
    }),
  })

  if (!groqRes.ok) {
    const err = await groqRes.text().catch(() => 'Unknown error')
    return NextResponse.json({ error: `AI error: ${err}` }, { status: 502 })
  }

  if (!stream) {
    const data = await groqRes.json()
    return NextResponse.json({ reply: data.choices?.[0]?.message?.content ?? '' })
  }

  const encoder = new TextEncoder()
  const decoder = new TextDecoder()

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
          if (content) {
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'text', content })}\n\n`))
          }
        } catch { /* ignore */ }
      }
    },
  })

  if (!groqRes.body) {
    return NextResponse.json({ error: 'No response body' }, { status: 502 })
  }
  groqRes.body.pipeThrough(transformed)

  return new Response(transformed.readable, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      'X-Accel-Buffering': 'no',
    },
  })
  } catch (err) {
    console.error('v1/chat error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
