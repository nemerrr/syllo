import { NextRequest } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { searchCourseDocuments, searchAllDocuments } from '@/services/search/retrieval'
import Anthropic from '@anthropic-ai/sdk'

export const runtime = 'nodejs'

export async function POST(request: NextRequest) {
  try {
    const supabase = createServerSupabaseClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 })
    }

    const { messages, courseId } = await request.json()
    const lastMessage = messages[messages.length - 1]?.content || ''

    // Get course info if courseId provided
    let courseInfo = 'General academic assistance'
    let searchResults: Array<{ content: string; documentId: string; pageNumber: number; metadata: Record<string, unknown> }> = []

    if (courseId) {
      const { data: course } = await supabase.from('courses').select('name, code').eq('id', courseId).single()
      if (course) {
        courseInfo = `${course.name}${course.code ? ` (${course.code})` : ''}`
      }
      searchResults = await searchCourseDocuments(lastMessage, courseId, user.id, 8)
    } else {
      searchResults = await searchAllDocuments(lastMessage, user.id, 6)
    }

    // Get document names for sources
    const sources = await Promise.all(
      searchResults.slice(0, 4).map(async (r) => {
        const { data: doc } = await supabase.from('documents').select('name, course_id, courses(name)').eq('id', r.documentId).single()
        return {
          document_name: doc?.name || 'Unknown document',
          course_name: (doc?.courses as { name: string } | undefined)?.name || courseInfo,
          page_number: r.pageNumber,
          document_id: r.documentId,
        }
      })
    )

    // Build context
    const contextParts = searchResults.map((r, i) => {
      const source = sources[i]
      return `[Source: ${source?.document_name || 'Document'}, Page ${r.pageNumber}]\n${r.content}`
    })

    const systemPrompt = `You are UniPilot, an expert academic tutor. You help students understand their course material.

COURSE CONTEXT: ${courseInfo}

${contextParts.length > 0 ? `RELEVANT MATERIAL FROM STUDENT'S DOCUMENTS:\n${contextParts.join('\n\n---\n\n')}` : 'No specific course materials found. Provide helpful general academic assistance.'}

Rules:
- If answering from the documents, cite them: "According to [document name]..."
- If using general knowledge, note it: "Based on general knowledge..."
- Be educational, clear, and encouraging
- Format with markdown when helpful (bullet points, bold key terms)
- Keep answers focused and practical`

    const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

    const stream = await client.messages.stream({
      model: 'claude-sonnet-4-6',
      max_tokens: 1500,
      system: systemPrompt,
      messages: messages.map((m: { role: string; content: string }) => ({ role: m.role as 'user' | 'assistant', content: m.content })),
    })

    const encoder = new TextEncoder()

    const readableStream = new ReadableStream({
      async start(controller) {
        // Send sources first
        if (sources.length > 0) {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'sources', sources })}\n\n`))
        }

        // Stream text
        for await (const chunk of stream) {
          if (chunk.type === 'content_block_delta' && chunk.delta.type === 'text_delta') {
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'text', content: chunk.delta.text })}\n\n`))
          }
        }

        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'done' })}\n\n`))
        controller.close()
      }
    })

    return new Response(readableStream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      }
    })
  } catch (e) {
    console.error('Chat error:', e)
    return new Response(JSON.stringify({ error: 'Chat failed' }), { status: 500 })
  }
}
