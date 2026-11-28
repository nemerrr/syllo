import { NextResponse } from 'next/server'
import { validateApiKey } from '@/lib/api/validate-key'

export const runtime = 'edge'

/**
 * POST /api/v1/revision
 *
 * Generate a concise revision sheet / cheat sheet for a topic.
 *
 * Headers:
 *   Authorization: Bearer syllo_live_...
 *
 * Body:
 *   {
 *     topic: string,
 *     content?: string,   // paste notes/text to summarize
 *     format?: "markdown" | "json"  // default "markdown"
 *   }
 *
 * Response (format=markdown):
 *   { "sheet": "# Topic\n\n## Key Concepts\n..." }
 *
 * Response (format=json):
 *   {
 *     "sheet": {
 *       "title": string,
 *       "keyConcepts": [{ "term": string, "definition": string }],
 *       "formulas": string[],
 *       "summaryPoints": string[]
 *     }
 *   }
 */
export async function POST(req: Request) {
  try {
  const auth = await validateApiKey(req.headers.get('authorization'))
  if (!auth.valid) {
    return NextResponse.json({ error: auth.error }, { status: auth.status })
  }

  let body: { topic?: string; content?: string; format?: string }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const { topic, content, format = 'markdown' } = body

  if (!topic || typeof topic !== 'string') {
    return NextResponse.json({ error: '`topic` is required' }, { status: 400 })
  }

  const useJson = format === 'json'

  const prompt = useJson
    ? `Create a structured revision sheet for: ${topic.slice(0, 1000)}${content ? `\n\nSource material:\n${String(content).slice(0, 5000)}` : ''}

Return ONLY valid JSON:
{
  "sheet": {
    "title": "Topic name",
    "keyConcepts": [{ "term": "Term", "definition": "Definition" }],
    "formulas": ["formula 1", "formula 2"],
    "summaryPoints": ["Key point 1", "Key point 2"]
  }
}`
    : `Create a concise, well-structured revision sheet in Markdown for: ${topic.slice(0, 1000)}${content ? `\n\nSource material:\n${String(content).slice(0, 5000)}` : ''}

Include: key concepts, important formulas/rules, and bullet-point summary. Use clear Markdown headings.`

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
      ...(useJson ? { response_format: { type: 'json_object' } } : {}),
    }),
  })

  if (!groqRes.ok) {
    const err = await groqRes.text().catch(() => 'Unknown error')
    return NextResponse.json({ error: `AI error: ${err}` }, { status: 502 })
  }

  const data = await groqRes.json()
  const raw = data.choices?.[0]?.message?.content ?? ''

  if (useJson) {
    try {
      return NextResponse.json(JSON.parse(raw))
    } catch {
      return NextResponse.json({ error: 'AI returned invalid JSON', raw }, { status: 502 })
    }
  }

  return NextResponse.json({ sheet: raw })
  } catch (err) {
    console.error('v1/revision error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
