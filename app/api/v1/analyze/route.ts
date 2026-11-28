import { NextResponse } from 'next/server'
import { validateApiKey } from '@/lib/api/validate-key'

export const runtime = 'edge'

/**
 * POST /api/v1/analyze
 *
 * Analyze a document, image, or lecture content using Gemini (multimodal).
 * Best for: PDFs, images, lecture slides, diagrams.
 *
 * Headers:
 *   Authorization: Bearer syllo_live_...
 *
 * Body — Option A (text/content):
 *   {
 *     content: string,          // text content (e.g. extracted PDF text)
 *     prompt?: string,          // what to do with it (default: summarize)
 *     type?: "summarize" | "explain" | "extract-concepts" | "custom"
 *   }
 *
 * Body — Option B (image/base64):
 *   {
 *     image: string,            // base64 encoded image data
 *     mimeType?: string,        // e.g. "image/jpeg", "image/png" (default: "image/jpeg")
 *     prompt?: string
 *   }
 *
 * Response:
 *   { "result": "..." }
 */
export async function POST(req: Request) {
  try {
  const auth = await validateApiKey(req.headers.get('authorization'))
  if (!auth.valid) {
    return NextResponse.json({ error: auth.error }, { status: auth.status })
  }

  if (!process.env.GEMINI_API_KEY) {
    return NextResponse.json({ error: 'Gemini API not configured' }, { status: 503 })
  }

  let body: {
    content?: string
    image?: string
    mimeType?: string
    prompt?: string
    type?: string
  }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const { content, image, mimeType = 'image/jpeg', prompt, type = 'summarize' } = body

  if (!content && !image) {
    return NextResponse.json({ error: 'Provide either `content` (text) or `image` (base64)' }, { status: 400 })
  }

  // Cap base64 image at ~10 MB
  if (image && (typeof image !== 'string' || image.length > 14_000_000)) {
    return NextResponse.json({ error: 'Image too large (max ~10 MB)' }, { status: 413 })
  }

  // Build the prompt
  const defaultPrompts: Record<string, string> = {
    summarize: 'Summarize this content clearly and concisely for a university student.',
    explain: 'Explain the key concepts in this content in simple terms with examples.',
    'extract-concepts': 'Extract and list all key concepts, terms, and important points from this content.',
    custom: prompt || 'Analyze this content.',
  }

  const userPrompt = type === 'custom' && prompt
    ? String(prompt).slice(0, 1000)
    : defaultPrompts[type] || defaultPrompts.summarize

  // Build Gemini request parts
  type GeminiPart =
    | { text: string }
    | { inline_data: { mime_type: string; data: string } }

  const parts: GeminiPart[] = [{ text: userPrompt }]

  if (image) {
    parts.push({
      inline_data: {
        mime_type: mimeType,
        data: String(image).replace(/^data:[^;]+;base64,/, ''), // strip data URL prefix if present
      },
    })
  }

  if (content) {
    parts.push({ text: `\n\nContent:\n${String(content).slice(0, 30000)}` })
  }

  const geminiRes = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts }],
        generationConfig: { maxOutputTokens: 2048, temperature: 0.4 },
      }),
    }
  )

  if (!geminiRes.ok) {
    const err = await geminiRes.text().catch(() => 'Unknown error')
    console.error('Gemini API error:', err)
    return NextResponse.json({ error: 'Analysis service temporarily unavailable. Please try again.' }, { status: 502 })
  }

  const data = await geminiRes.json()
  const result = data.candidates?.[0]?.content?.parts?.[0]?.text ?? ''

  return NextResponse.json({ result })
  } catch (err) {
    console.error('v1/analyze error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
