import { createServerSupabaseClient, createServiceClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { extractTextFromBuffer } from '@/services/documents/processor'
import { chunkText } from '@/services/documents/chunker'
import { claudeProvider } from '@/services/ai/claude'

export const runtime = 'nodejs'
export const maxDuration = 120

export async function POST(req: Request) {
  const supabase = createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { documentId } = await req.json()
  if (!documentId) return NextResponse.json({ error: 'Missing documentId' }, { status: 400 })

  const { data: doc, error } = await supabase
    .from('documents')
    .select('*')
    .eq('id', documentId)
    .eq('user_id', user.id)
    .single()

  if (error || !doc) return NextResponse.json({ error: 'Document not found' }, { status: 404 })

  const serviceClient = createServiceClient()
  const { data: fileData, error: downloadError } = await serviceClient.storage
    .from('documents')
    .download(doc.file_path)

  if (downloadError || !fileData) {
    await supabase.from('documents').update({ status: 'error' }).eq('id', documentId)
    return NextResponse.json({ error: 'Could not download file' }, { status: 500 })
  }

  const buffer = Buffer.from(await fileData.arrayBuffer())
  const text = await extractTextFromBuffer(buffer, doc.file_type, doc.name)

  if (!text || text.length < 10) {
    // Still mark as ready so the user can see the file — just no searchable content
    await supabase.from('documents').update({ status: 'ready', page_count: 0, summary: 'Text could not be extracted from this file.' }).eq('id', documentId)
    return NextResponse.json({ ok: true, chunks: 0, summary: null, warning: 'Text extraction returned empty — file stored without content.' })
  }

  const chunks = chunkText(text, 800, 100)

  // Generate embeddings if OpenAI key available, otherwise store without
  let processedChunks = 0
  const hasOpenAI = !!process.env.OPENAI_API_KEY

  for (const chunk of chunks) {
    let embedding = null
    if (hasOpenAI) {
      try {
        const { generateEmbedding } = await import('@/services/embeddings/openai')
        embedding = await generateEmbedding(chunk.content)
      } catch {}
    }

    await supabase.from('document_chunks').insert({
      document_id: documentId,
      course_id: doc.course_id,
      user_id: user.id,
      content: chunk.content,
      page_number: chunk.pageNumber,
      chunk_index: chunk.chunkIndex,
      embedding,
      metadata: { fileName: doc.name, fileType: doc.file_type },
    })
    processedChunks++
  }

  // Generate summary using Claude
  let summary = null
  try {
    const analysis = await claudeProvider.analyzeDocument(text, doc.name)
    summary = analysis.summary
  } catch {}

  await supabase.from('documents').update({
    status: 'ready',
    page_count: chunks.length,
    summary,
  }).eq('id', documentId)

  return NextResponse.json({ ok: true, chunks: processedChunks, summary })
}
