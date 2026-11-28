import { NextResponse } from 'next/server'
import { validateApiKey } from '@/lib/api/validate-key'

export const runtime = 'edge'

/**
 * POST /api/v1/explain
 *
 * Explain a concept or passage clearly for a student.
 *
 * Headers:
 *   Authorization: Bearer syllo_live_...
 *
 * Body:
 *   {
 *     topic: string,         // what to explain
 *     context?: string,      // extra context (e.g. excerpt from notes)
 *     level?: "beginner" | "intermediate" | "advanced"  // default "intermediate"
 *   }
 *
 * Response:
 *   { "explanation": "..." }
 */
export async function POST(req: Request) {
  try {
  const auth = await validateApiKey(req.headers.get('authorization'))
  if (!auth.valid) {
    return NextResponse.json({ error: auth.error }, { status: auth.status })
  }

  let body: { topic?: string; context?: string; level?: string }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const { topic, context, level = 'intermediate' } = body

  if (!topic || typeof topic !== 'string') {
    return NextResponse.json({ error: '`topic` is required' }, { status: 400 })
  }

  const prompt = `Explain the following for a ${level} university student:

Topic: ${topic.slice(0, 2000)}${context ? `\n\nAdditional context:\n${String(context).slice(0, 3000)}` : ''}

Provide:
1. A clear definition or core idea
2. Why it matters
3. A concrete example or analogy
4. Key points to remember

Be educational and thorough but concise.`

  const groqRes = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 1200,
      stream: false,
    }),
  })

  if (!groqRes.ok) {
    const err = await groqRes.text().catch(() => 'Unknown error')
    return NextResponse.json({ error: `AI error: ${err}` }, { status: 502 })
  }

  const data = await groqRes.json()
  return NextResponse.json({ explanation: data.choices?.[0]?.message?.content ?? '' })
  } catch (err) {
    console.error('v1/explain error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
