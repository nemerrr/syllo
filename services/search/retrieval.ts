import { createServiceClient } from '@/lib/supabase/server'
import { generateEmbedding } from '@/services/embeddings/openai'

export interface SearchResult {
  id: string
  documentId: string
  content: string
  pageNumber: number
  similarity: number
  metadata: Record<string, unknown>
}

export async function searchCourseDocuments(
  query: string,
  courseId: string,
  userId: string,
  limit = 8
): Promise<SearchResult[]> {
  try {
    const embedding = await generateEmbedding(query)
    const supabase = createServiceClient()

    const { data, error } = await supabase.rpc('search_documents', {
      query_embedding: embedding,
      match_course_id: courseId,
      match_user_id: userId,
      match_threshold: 0.6,
      match_count: limit
    })

    if (error) throw error
    return (data || [])
      .filter((r: { content: string }) => r.content && r.content.trim().length > 50)
      .map((r: { id: string; document_id: string; content: string; page_number: number; similarity: number; metadata: Record<string, unknown> }) => ({
        id: r.id,
        documentId: r.document_id,
        content: r.content,
        pageNumber: r.page_number,
        similarity: r.similarity,
        metadata: r.metadata,
      }))
  } catch (e) {
    console.error('Search error:', e)
    return []
  }
}

export async function searchAllDocuments(
  query: string,
  userId: string,
  limit = 10
): Promise<SearchResult[]> {
  try {
    const supabase = createServiceClient()

    const { data, error } = await supabase
      .from('document_chunks')
      .select('id, document_id, content, page_number, metadata')
      .eq('user_id', userId)
      .limit(limit)

    if (error) throw error
    return (data || [])
      .filter((d: { content: string }) => d.content && d.content.trim().length > 50)
      .map((d: { id: string; document_id: string; content: string; page_number: number; metadata: Record<string, unknown> }) => ({
        id: d.id,
        documentId: d.document_id,
        content: d.content,
        pageNumber: d.page_number,
        similarity: 0.8,
        metadata: d.metadata
      }))
  } catch (e) {
    console.error('Search error:', e)
    return []
  }
}
