import { createServerSupabaseClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

// Node runtime required for FormData binary handling
export const runtime = 'nodejs'

export async function POST(req: Request) {
  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json({ error: 'Transcription not configured' }, { status: 503 })
  }

  const supabase = createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  let formData: FormData
  try {
    formData = await req.formData()
  } catch {
    return NextResponse.json({ error: 'Invalid form data' }, { status: 400 })
  }

  const audio = formData.get('audio') as File | null
  if (!audio) return NextResponse.json({ error: 'No audio file' }, { status: 400 })
  if (audio.size === 0) return NextResponse.json({ error: 'Empty audio file' }, { status: 400 })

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
    return NextResponse.json({ error: `Whisper ${res.status}: ${err.slice(0, 200)}` }, { status: 502 })
  }

  const data = await res.json() as { text?: string }
  return NextResponse.json({ text: data.text || '' })
}
