import { createServerSupabaseClient, createServiceClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { checkAndDeductCredits, CREDIT_COSTS } from '@/lib/credits'
import { rateLimit, RATE_LIMITS } from '@/lib/ratelimit'

export const runtime = 'edge'

export async function POST(req: Request) {
  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json({ error: 'TTS not configured' }, { status: 503 })
  }

  try {
    const supabase = createServerSupabaseClient()
    const [{ data: { user } }, body] = await Promise.all([
      supabase.auth.getUser(),
      req.json().catch(() => null),
    ])

    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    if (!rateLimit(user.id, 'tts', RATE_LIMITS.tts)) {
      return NextResponse.json({ error: 'Too many requests. Please wait a moment.' }, { status: 429 })
    }

    // Validate body BEFORE deducting credits
    const { text } = (body || {}) as { text?: string }
    if (!text?.trim()) return NextResponse.json({ error: 'No text' }, { status: 400 })

    // Atomic credit check + deduction
    const { data: profile } = await supabase.from('student_profiles').select('plan').eq('user_id', user.id).single()
    const plan = profile?.plan || 'free'
    const result = await checkAndDeductCredits(createServiceClient(), user.id, plan, CREDIT_COSTS.voice)
    if (!result.allowed) {
      return NextResponse.json({ error: 'daily_limit', used: result.used, limit: result.limit, plan }, { status: 429 })
    }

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
      console.error('TTS API error:', err)
      return NextResponse.json({ error: 'Text-to-speech service temporarily unavailable.' }, { status: 502 })
    }

    return new Response(res.body, {
      headers: {
        'Content-Type': 'audio/mpeg',
        'Cache-Control': 'no-cache',
      },
    })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
