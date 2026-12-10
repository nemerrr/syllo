import { createServerSupabaseClient, createServiceClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { extractTextFromBuffer } from '@/services/documents/processor'
import { chunkText } from '@/services/documents/chunker'
import { openaiProvider as claudeProvider } from '@/services/ai/openai'
import { CREDIT_COSTS, checkAndDeductCredits } from '@/lib/credits'

export const runtime = 'nodejs'
export const maxDuration = 120

export async function POST(req: Request) {
  try {
  const supabase = createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  let documentId: string
  try {
    const body = await req.json()
    documentId = body.documentId
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 })
  }
  if (!documentId) return NextResponse.json({ error: 'Missing documentId' }, { status: 400 })
  const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
  if (!UUID_RE.test(documentId)) return NextResponse.json({ error: 'Invalid ID format' }, { status: 400 })

  // Verify document exists and belongs to user BEFORE deducting credits
  const { data: doc, error } = await supabase
    .from('documents')
    .select('*')
    .eq('id', documentId)
    .eq('user_id', user.id)
    .single()

  if (error || !doc) return NextResponse.json({ error: 'Document not found' }, { status: 404 })

  // Credit check for document processing (AI embeddings + summary)
  const serviceClient = createServiceClient()
  const { data: profileData } = await supabase.from('student_profiles').select('plan').eq('user_id', user.id).single()
  const plan = profileData?.plan || 'free'
  const creditResult = await checkAndDeductCredits(serviceClient, user.id, plan, CREDIT_COSTS.pdf)
  if (!creditResult.allowed) {
    return NextResponse.json({ error: 'daily_limit', used: creditResult.used, limit: creditResult.limit, plan }, { status: 429 })
  }

  const { data: fileData, error: downloadError } = await serviceClient.storage
    .from('documents')
    .download(doc.file_path)

  if (downloadError || !fileData) {
    await supabase.from('documents').update({ status: 'error' }).eq('id', documentId)
    return NextResponse.json({ error: 'Could not download file' }, { status: 500 })
  }

  const buffer = Buffer.from(await fileData.arrayBuffer())
  const text = await extractTextFromBuffer(buffer, doc.file_type, doc.name)

  if (!text || text.trim().length < 10) {
    // Still mark as ready so the user can see the file — just no searchable content
    const { data: updatedDoc } = await supabase.from('documents').update({ status: 'ready', page_count: 0, summary: 'Text could not be extracted from this file.' }).eq('id', documentId).select().single()
    return NextResponse.json(updatedDoc || { id: documentId, name: doc.name, file_type: doc.file_type, file_size: doc.file_size, status: 'ready', page_count: 0, summary: 'Text could not be extracted from this file.', created_at: doc.created_at })
  }

  // Minimum content threshold: if the extracted text is too short to be meaningful,
  // skip AI summarization to avoid hallucinated summaries based on the filename.
  const MIN_CONTENT_LENGTH = 50
  const hasMinimalContent = text.trim().length < MIN_CONTENT_LENGTH

  if (hasMinimalContent) {
    const { data: updatedDoc } = await supabase.from('documents').update({
      status: 'ready',
      page_count: 0,
      summary: 'Document has insufficient content for summarization.',
    }).eq('id', documentId).select().single()
    return NextResponse.json(updatedDoc || { id: documentId, name: doc.name, file_type: doc.file_type, file_size: doc.file_size, status: 'ready', page_count: 0, summary: 'Document has insufficient content for summarization.', created_at: doc.created_at })
  }

  const chunks = chunkText(text, 800, 100)

  // Generate embeddings and insert chunks in batches (not one-by-one)
  const hasOpenAI = !!process.env.OPENAI_API_KEY
  const BATCH_SIZE = 20

  const allRows: Array<{
    document_id: string; course_id: string; user_id: string;
    content: string; page_number: number; chunk_index: number;
    embedding: number[] | null; metadata: Record<string, string>;
  }> = []

  // Build all rows, generating embeddings in batches
  for (let i = 0; i < chunks.length; i += BATCH_SIZE) {
    const batch = chunks.slice(i, i + BATCH_SIZE)
    let embeddings: (number[] | null)[] = batch.map(() => null)

    if (hasOpenAI) {
      try {
        const { generateEmbedding } = await import('@/services/embeddings/openai')
        embeddings = await Promise.all(
          batch.map(c => generateEmbedding(c.content).catch(() => null))
        )
      } catch {}
    }

    for (let j = 0; j < batch.length; j++) {
      allRows.push({
        document_id: documentId,
        course_id: doc.course_id,
        user_id: user.id,
        content: batch[j].content,
        page_number: batch[j].pageNumber,
        chunk_index: batch[j].chunkIndex,
        embedding: embeddings[j],
        metadata: { fileName: doc.name, fileType: doc.file_type },
      })
    }
  }

  // Bulk insert all chunks at once
  let processedChunks = 0
  if (allRows.length > 0) {
    const { error: insertError } = await supabase.from('document_chunks').insert(allRows)
    if (insertError) {
      console.error('Chunk insert error:', insertError)
      // Mark document as failed so the user knows processing didn't complete
      await supabase.from('documents').update({
        status: 'error',
        summary: 'Failed to store document chunks. Please try re-uploading.',
      }).eq('id', documentId).eq('user_id', user.id)
      return NextResponse.json({ error: 'Failed to store document chunks' }, { status: 500 })
    }
    processedChunks = allRows.length
  }

  // Generate summary using Claude
  let summary = null
  try {
    const analysis = await claudeProvider.analyzeDocument(text, doc.name)
    summary = analysis.summary
  } catch {}

  const { data: updatedDoc } = await supabase.from('documents').update({
    status: 'ready',
    page_count: chunks.length,
    summary,
  }).eq('id', documentId).select().single()

  return NextResponse.json(updatedDoc || { ok: true, chunks: processedChunks, summary })
  } catch (err) {
    console.error('Document process error:', err)
    return NextResponse.json({ error: 'Failed to process document' }, { status: 500 })
  }
}
