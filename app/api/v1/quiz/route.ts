import { NextResponse } from 'next/server'
import { validateApiKey } from '@/lib/api/validate-key'

export const runtime = 'edge'

/**
 * POST /api/v1/quiz
 *
 * Generate multiple-choice quiz questions on any topic.
 *
 * Headers:
 *   Authorization: Bearer syllo_live_...
 *
 * Body:
 *   {
 *     topic: string,
 *     count?: number,    // 1–20, default 5
 *     difficulty?: "easy" | "medium" | "hard",  // default "medium"
 *     content?: string   // optional study material to base questions on
 *   }
 *
 * Response:
 *   {
 *     questions: [
 *       {
 *         question: string,
 *         options: [string, string, string, string],
 *         answer: string,       // the correct option text
 *         explanation: string
 *       }
 *     ]
 *   }
 */
export async function POST(req: Request) {
  try {
  const auth = await validateApiKey(req.headers.get('authorization'))
  if (!auth.valid) {
    return NextResponse.json({ error: auth.error }, { status: auth.status })
  }

  let body: { topic?: string; count?: number; difficulty?: string; content?: string }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const { topic, count = 5, difficulty = 'medium', content } = body

  if (!topic || typeof topic !== 'string') {
    return NextResponse.json({ error: '`topic` is required' }, { status: 400 })
  }

  const safeCount = Math.min(Math.max(1, Number(count) || 5), 20)

  const prompt = `Generate exactly ${safeCount} multiple-choice quiz questions about: ${topic.slice(0, 1000)}
Difficulty: ${difficulty}${content ? `\n\nBase questions on this material:\n${String(content).slice(0, 4000)}` : ''}

Return ONLY valid JSON in this exact format (no markdown, no explanation):
{
  "questions": [
    {
      "question": "Question text here?",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "answer": "Option A",
      "explanation": "Brief explanation of why this is correct."
    }
  ]
}`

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
      response_format: { type: 'json_object' },
    }),
  })

  if (!groqRes.ok) {
    const err = await groqRes.text().catch(() => 'Unknown error')
    return NextResponse.json({ error: `AI error: ${err}` }, { status: 502 })
  }

  const data = await groqRes.json()
  const raw = data.choices?.[0]?.message?.content ?? '{}'

  try {
    const parsed = JSON.parse(raw)
    return NextResponse.json(parsed)
  } catch {
    return NextResponse.json({ error: 'AI returned invalid JSON', raw }, { status: 502 })
  }
  } catch (err) {
    console.error('v1/quiz error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
