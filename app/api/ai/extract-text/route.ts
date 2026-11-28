import { createServerSupabaseClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export const runtime = 'edge'

export async function POST(req: Request) {
  try {
    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json({ error: 'AI service not configured' }, { status: 503 })
    }

    const supabase = createServerSupabaseClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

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

    const res = await fetch('https://api.openai.com/v1/chat/completions', {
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
