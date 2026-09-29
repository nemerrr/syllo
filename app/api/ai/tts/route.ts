import { createServerSupabaseClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export const runtime = 'edge'

export async function POST(req: Request) {
  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json({ error: 'TTS not configured' }, { status: 503 })
  }

  const supabase = createServerSupabaseClient()
  const [{ data: { user } }, body] = await Promise.all([
    supabase.auth.getUser(),
    req.json(),
  ])

  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { text } = body as { text?: string; lang?: string }
  if (!text?.trim()) return NextResponse.json({ error: 'No text' }, { status: 400 })

  const res = await fetch('https://api.openai.com/v1/audio/speech', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'tts-1',
      input: text.slice(0, 4096),
      voice: 'nova',
      response_format: 'mp3',
      speed: 1.0,
    }),
  })

  if (!res.ok) {
    const err = await res.text().catch(() => 'TTS error')
    return NextResponse.json({ error: err }, { status: 502 })
  }

  return new Response(res.body, {
    headers: {
      'Content-Type': 'audio/mpeg',
      'Cache-Control': 'no-cache',
    },
  })
}
