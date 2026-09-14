import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient, createServiceClient } from '@/lib/supabase/server'
import { extractTextFromBuffer } from '@/services/documents/processor'
import { chunkText } from '@/services/documents/chunker'
import { generateEmbeddings } from '@/services/embeddings/openai'
import { claudeProvider } from '@/services/ai/claude'

export async function POST(request: NextRequest) {
  try {
    const supabase = createServerSupabaseClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { documentId } = await request.json()
    if (!documentId) return NextResponse.json({ error: 'documentId required' }, { status: 400 })

    // Get document
    const { data: doc, error: docError } = await supabase
      .from('documents')
      .select('*')
      .eq('id', documentId)
      .eq('user_id', user.id)
      .single()

    if (docError || !doc) return NextResponse.json({ error: 'Document not found' }, { status: 404 })

    // Update status to processing
    await supabase.from('documents').update({ status: 'processing' }).eq('id', documentId)

    // Download from storage
    const serviceClient = createServiceClient()
    let text = ''
    let pageCount = 1

    try {
      const { data: fileData, error: downloadError } = await serviceClient.storage
        .from('documents')
        .download(doc.file_path)

      if (!downloadError && fileData) {
        const buffer = Buffer.from(await fileData.arrayBuffer())
        text = await extractTextFromBuffer(buffer, doc.file_type, doc.name)
        pageCount = Math.ceil(text.split('\n').length / 30) || 1
      }
    } catch (e) {
      console.error('Storage download error:', e)
      // Continue with empty text — document still gets recorded
    }

    // Generate summary and analysis
    let summary = null
    if (text.length > 100) {
      try {
        const analysis = await claudeProvider.analyzeDocument(text, doc.name)
        summary = analysis.summary
        pageCount = analysis.pageCount || pageCount
      } catch (e) {
        console.error('Analysis error:', e)
      }
    }

    // Chunk text and generate embeddings
    if (text.length > 50) {
      try {
        const chunks = chunkText(text, 600, 80)
        const batchSize = 20

        for (let i = 0; i < chunks.length; i += batchSize) {
          const batch = chunks.slice(i, i + batchSize)
          const embeddings = await generateEmbeddings(batch.map(c => c.content))

          const rows = batch.map((chunk, j) => ({
            document_id: documentId,
            course_id: doc.course_id,
            user_id: user.id,
            content: chunk.content,
            page_number: chunk.pageNumber,
            chunk_index: chunk.chunkIndex,
            embedding: embeddings[j],
            metadata: { document_name: doc.name },
          }))

          await supabase.from('document_chunks').insert(rows)
        }
      } catch (e) {
        console.error('Embedding error:', e)
      }
    }

    // Update document as ready
    const { data: updatedDoc } = await supabase
      .from('documents')
      .update({
        status: 'ready',
        page_count: pageCount,
        summary,
      })
      .eq('id', documentId)
      .select()
      .single()

    return NextResponse.json(updatedDoc)
  } catch (e) {
    console.error('Process error:', e)
    // Mark as error
    try {
      const supabase = createServerSupabaseClient()
      const { documentId } = await (request.clone()).json().catch(() => ({ documentId: null }))
      if (documentId) {
        await supabase.from('documents').update({ status: 'error' }).eq('id', documentId)
      }
    } catch {}
    return NextResponse.json({ error: 'Processing failed' }, { status: 500 })
  }
}
