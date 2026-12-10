import { createServerSupabaseClient, createServiceClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { rateLimit, RATE_LIMITS } from '@/lib/ratelimit'
import { checkAndDeductCredits, CREDIT_COSTS } from '@/lib/credits'

export const runtime = 'edge'

/** Retry fetch on 5xx / network errors with exponential backoff (1s, 2s). */
async function fetchWithRetry(url: string, init: RequestInit, maxRetries = 2): Promise<Response> {
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await fetch(url, init)
      // Only retry on server errors (5xx), not client errors (4xx)
      if (res.status >= 500 && attempt < maxRetries) {
        const delay = 1000 * Math.pow(2, attempt) // 1s, 2s
        console.warn(`[extract-text] Retry ${attempt + 1}/${maxRetries} after ${res.status}, waiting ${delay}ms`)
        await new Promise(r => setTimeout(r, delay))
        continue
      }
      return res
    } catch (err) {
      // Network failures (DNS, timeout, connection reset, etc.)
      if (attempt < maxRetries) {
        const delay = 1000 * Math.pow(2, attempt)
        console.warn(`[extract-text] Retry ${attempt + 1}/${maxRetries} after network error, waiting ${delay}ms`, err)
        await new Promise(r => setTimeout(r, delay))
        continue
      }
      throw err
    }
  }
}

export async function POST(req: Request) {
  try {
    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json({ error: 'AI service not configured' }, { status: 503 })
    }

    const supabase = createServerSupabaseClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    if (!rateLimit(user.id, 'extract-text', RATE_LIMITS['extract-text'])) {
      return NextResponse.json({ error: 'Too many requests. Please wait a moment.' }, { status: 429 })
    }

    const body = await req.json().catch(() => null)
    if (!body?.file || !body?.fileName) {
      return NextResponse.json({ error: 'Missing file or fileName' }, { status: 400 })
    }

    const { file, fileName, mimeType = 'application/octet-stream' } = body as {
      file: string; fileName: string; mimeType?: string
    }

    // Cap at ~15 MB base64
    if (typeof file !== 'string' || file.length > 20_000_000) {
      return NextResponse.json({ error: 'File too large (max ~10 MB)' }, { status: 413 })
    }

    // Atomic credit check + deduction
    const { data: profile } = await supabase.from('student_profiles').select('plan').eq('user_id', user.id).single()
    const plan = profile?.plan || 'free'
    const creditResult = await checkAndDeductCredits(createServiceClient(), user.id, plan, CREDIT_COSTS.image)
    if (!creditResult.allowed) {
      return NextResponse.json({ error: 'daily_limit', used: creditResult.used, limit: creditResult.limit, plan }, { status: 429 })
    }

    // Plain text files: decode directly
    if (mimeType.startsWith('text/') || /\.(txt|md|csv)$/i.test(fileName)) {
      const text = atob(file)
      if (!text || text.trim().length < 5) {
        return NextResponse.json({ error: 'File appears empty.' }, { status: 422 })
      }
      return NextResponse.json({ text: text.slice(0, 50000) })
    }

    // PDF and document files: use GPT-4o to extract text (most reliable across all environments)
    const dataUrl = `data:${mimeType};base64,${file}`

    const res = await fetchWithRetry('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o',
        max_tokens: 8000,
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'file',
                file: {
                  filename: fileName,
                  file_data: dataUrl,
                },
              },
              {
                type: 'text',
                text: 'Extract and transcribe ALL the text content from this document exactly as written. Include all headings, paragraphs, lists, and details. Output only the extracted text with no extra commentary or formatting changes.',
              },
            ],
          },
        ],
      }),
    })

    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      console.error('OpenAI extract-text error:', res.status, err)
      return NextResponse.json({ error: 'Could not read this file. Try a different format.' }, { status: 502 })
    }

    const data = await res.json()
    const text = data.choices?.[0]?.message?.content || ''

    if (!text || text.trim().length < 5) {
      return NextResponse.json({ error: 'Could not extract text from this file.' }, { status: 422 })
    }

    return NextResponse.json({ text: text.slice(0, 50000) })
  } catch (e) {
    console.error('Extract text error:', e)
    return NextResponse.json({ error: 'Failed to process file' }, { status: 500 })
  }
}
