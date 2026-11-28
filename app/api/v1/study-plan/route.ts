import { NextResponse } from 'next/server'
import { validateApiKey } from '@/lib/api/validate-key'

export const runtime = 'edge'

/**
 * POST /api/v1/study-plan
 *
 * Generate a structured study plan for an exam or assignment.
 *
 * Headers:
 *   Authorization: Bearer syllo_live_...
 *
 * Body:
 *   {
 *     subject: string,
 *     examDate: string,       // ISO date: "2025-04-15"
 *     topics?: string[],      // list of topics to cover
 *     hoursPerDay?: number,   // default 2
 *     currentLevel?: "beginner" | "intermediate" | "advanced"
 *   }
 *
 * Response:
 *   {
 *     plan: {
 *       overview: string,
 *       days: [
 *         { day: number, date: string, focus: string, tasks: string[], hours: number }
 *       ],
 *       tips: string[]
 *     }
 *   }
 */
export async function POST(req: Request) {
  try {
  const auth = await validateApiKey(req.headers.get('authorization'))
  if (!auth.valid) {
    return NextResponse.json({ error: auth.error }, { status: auth.status })
  }

  let body: {
    subject?: string
    examDate?: string
    topics?: string[]
    hoursPerDay?: number
    currentLevel?: string
  }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const { subject, examDate, topics = [], hoursPerDay = 2, currentLevel = 'intermediate' } = body

  if (!subject || typeof subject !== 'string') {
    return NextResponse.json({ error: '`subject` is required' }, { status: 400 })
  }
  if (!examDate || typeof examDate !== 'string') {
    return NextResponse.json({ error: '`examDate` is required (ISO date string)' }, { status: 400 })
  }

  const daysUntil = Math.max(1, Math.ceil((new Date(examDate).getTime() - Date.now()) / 86400000))
  const topicList = Array.isArray(topics) ? topics.slice(0, 20).join(', ') : ''

  const prompt = `Create a detailed study plan for a university student.

Subject: ${subject}
Exam date: ${examDate} (${daysUntil} days away)
Available hours/day: ${hoursPerDay}
Current level: ${currentLevel}${topicList ? `\nTopics to cover: ${topicList}` : ''}

Return ONLY valid JSON (no markdown):
{
  "plan": {
    "overview": "Brief summary of the strategy",
    "days": [
      { "day": 1, "date": "YYYY-MM-DD", "focus": "Topic name", "tasks": ["Task 1", "Task 2"], "hours": 2 }
    ],
    "tips": ["Study tip 1", "Study tip 2", "Study tip 3"]
  }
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
    return NextResponse.json(JSON.parse(raw))
  } catch {
    return NextResponse.json({ error: 'AI returned invalid JSON', raw }, { status: 502 })
  }
  } catch (err) {
    console.error('v1/study-plan error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
