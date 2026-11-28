import { createServerSupabaseClient, createServiceClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { checkAndDeductCredits, CREDIT_COSTS } from '@/lib/credits'

export const runtime = 'edge'

export async function POST(req: Request) {
  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json({ error: 'AI service not configured' }, { status: 503 })
  }

  try {
    const supabase = createServerSupabaseClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    // Validate body BEFORE deducting credits
    const body = await req.json().catch(() => null)
    if (!body?.image) return NextResponse.json({ error: 'No image provided' }, { status: 400 })

    const { image, mimeType = 'image/jpeg' } = body

    // Cap base64 image at ~10 MB — check BEFORE deducting credits
    if (typeof image !== 'string' || image.length > 14_000_000) {
      return NextResponse.json({ error: 'Image too large (max ~10 MB)' }, { status: 413 })
    }

    // Atomic credit check + deduction
    const { data: profile } = await supabase.from('student_profiles').select('plan').eq('user_id', user.id).single()
    const plan = profile?.plan || 'free'
    const result = await checkAndDeductCredits(createServiceClient(), user.id, plan, CREDIT_COSTS.image)
    if (!result.allowed) {
      return NextResponse.json({ error: 'daily_limit', used: result.used, limit: result.limit, plan }, { status: 429 })
    }

    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o',
        max_tokens: 2000,
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'text',
                text: 'Extract and transcribe all the text from this image exactly as written. If it is an assignment or question sheet, include all instructions, questions, and requirements. Output only the extracted text with no extra commentary.',
              },
              {
                type: 'image_url',
                image_url: { url: `data:${mimeType};base64,${image}`, detail: 'high' },
              },
            ],
          },
        ],
      }),
    })

    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      console.error('Vision API error:', err.error?.message || 'Unknown')
      return NextResponse.json({ error: 'Image analysis service temporarily unavailable.' }, { status: 502 })
    }

    const data = await res.json()
    const text = data.choices?.[0]?.message?.content || ''
    return NextResponse.json({ text })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
