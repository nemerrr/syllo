import { createServerSupabaseClient, createServiceClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { checkAndDeductCredits, CREDIT_COSTS } from '@/lib/credits'
import { rateLimit, RATE_LIMITS } from '@/lib/ratelimit'

export const runtime = 'edge'

/** Retry fetch on 5xx / network errors with exponential backoff (1s, 2s). */
async function fetchWithRetry(url: string, init: RequestInit, maxRetries = 2): Promise<Response> {
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await fetch(url, init)
      // Only retry on server errors (5xx), not client errors (4xx)
      if (res.status >= 500 && attempt < maxRetries) {
        const delay = 1000 * Math.pow(2, attempt) // 1s, 2s
        console.warn(`[read-image] Retry ${attempt + 1}/${maxRetries} after ${res.status}, waiting ${delay}ms`)
        await new Promise(r => setTimeout(r, delay))
        continue
      }
      return res
    } catch (err) {
      // Network failures (DNS, timeout, connection reset, etc.)
      if (attempt < maxRetries) {
        const delay = 1000 * Math.pow(2, attempt)
        console.warn(`[read-image] Retry ${attempt + 1}/${maxRetries} after network error, waiting ${delay}ms`, err)
        await new Promise(r => setTimeout(r, delay))
        continue
      }
      throw err
    }
  }
}

export async function POST(req: Request) {
  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json({ error: 'AI service not configured' }, { status: 503 })
  }

  try {
    const supabase = createServerSupabaseClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    if (!rateLimit(user.id, 'read-image', RATE_LIMITS['read-image'])) {
      return NextResponse.json({ error: 'Too many requests. Please wait a moment.' }, { status: 429 })
    }

    // Validate body BEFORE deducting credits
    const body = await req.json().catch(() => null)
    if (!body?.image) return NextResponse.json({ error: 'No image provided' }, { status: 400 })

    const { image, mimeType = 'image/jpeg' } = body

    // Cap base64 image at ~10 MB — check BEFORE deducting credits
    if (typeof image !== 'string' || image.length > 14_000_000) {
      return NextResponse.json({ error: 'Image too large (max ~10 MB)' }, { status: 413 })
    }

    // Validate base64 format — strip data URL prefix if present, then check characters
    const base64Data = image.replace(/^data:[^;]+;base64,/, '')
    if (!/^[A-Za-z0-9+/]+=*$/.test(base64Data)) {
      return NextResponse.json({ error: 'Invalid image data' }, { status: 400 })
    }

    // Atomic credit check + deduction
    const { data: profile } = await supabase.from('student_profiles').select('plan').eq('user_id', user.id).single()
    const plan = profile?.plan || 'free'
    const result = await checkAndDeductCredits(createServiceClient(), user.id, plan, CREDIT_COSTS.image)
    if (!result.allowed) {
      return NextResponse.json({ error: 'daily_limit', used: result.used, limit: result.limit, plan }, { status: 429 })
    }

    const res = await fetchWithRetry('https://api.openai.com/v1/chat/completions', {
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
