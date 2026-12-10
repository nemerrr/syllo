import { createServerSupabaseClient, createServiceClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { checkAndDeductCredits, CREDIT_COSTS } from '@/lib/credits'
import { rateLimit, RATE_LIMITS } from '@/lib/ratelimit'

// Node runtime required for FormData binary handling
export const runtime = 'nodejs'

export async function POST(req: Request) {
  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json({ error: 'Transcription not configured' }, { status: 503 })
  }

  try {
  const supabase = createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  if (!rateLimit(user.id, 'transcribe', RATE_LIMITS.transcribe)) {
    return NextResponse.json({ error: 'Too many requests. Please wait a moment.' }, { status: 429 })
  }

  // Validate body BEFORE deducting credits
  let formData: FormData
  try {
    formData = await req.formData()
  } catch {
    return NextResponse.json({ error: 'Invalid form data' }, { status: 400 })
  }

  const audio = formData.get('audio') as File | null
  if (!audio) return NextResponse.json({ error: 'No audio file' }, { status: 400 })
  if (audio.size === 0) return NextResponse.json({ error: 'Empty audio file' }, { status: 400 })
  // Whisper max is 25 MB
  if (audio.size > 25 * 1024 * 1024) return NextResponse.json({ error: 'Audio too large (max 25 MB)' }, { status: 413 })

  // Credit check + deduction (after body validation)
  const { data: profile } = await supabase.from('student_profiles').select('plan').eq('user_id', user.id).single()
  const plan = profile?.plan || 'free'
  const creditResult = await checkAndDeductCredits(createServiceClient(), user.id, plan, CREDIT_COSTS.voice)
  if (!creditResult.allowed) {
    return NextResponse.json({ error: 'daily_limit', used: creditResult.used, limit: creditResult.limit, plan }, { status: 429 })
  }

  // OpenAI Whisper needs a proper filename with extension
  const ext = audio.type.includes('ogg') ? 'ogg'
             : audio.type.includes('mp4') ? 'mp4'
             : 'webm'
  const file = new File([audio], `audio.${ext}`, { type: audio.type })

  const whisperForm = new FormData()
  whisperForm.append('file', file)
  whisperForm.append('model', 'whisper-1')
  whisperForm.append('response_format', 'json')

  const res = await fetch('https://api.openai.com/v1/audio/transcriptions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
    },
    body: whisperForm,
  })

  if (!res.ok) {
    const err = await res.text().catch(() => 'Transcription failed')
    console.error('[transcribe] Whisper error', res.status, err)
    return NextResponse.json({ error: 'Transcription service temporarily unavailable. Please try again.' }, { status: 502 })
  }

  const data = await res.json() as { text?: string }
  return NextResponse.json({ text: data.text || '' })
  } catch (err) {
    console.error('Transcribe route error:', err)
    return NextResponse.json({ error: 'Transcription failed' }, { status: 500 })
  }
}
