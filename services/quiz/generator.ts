import { openaiProvider as claudeProvider } from '@/services/ai/openai'
import { searchCourseDocuments } from '@/services/search/retrieval'
import { createServiceClient } from '@/lib/supabase/server'

export async function generateQuizFromCourse(
  courseId: string,
  userId: string,
  topic: string,
  count: number,
  difficulty: string,
  type: string,
  courseName?: string,
  uploadedContent?: string
) {
  let context = ''

  // 1. If the caller sent uploaded content (pasted/scanned notes), use it directly
  if (uploadedContent && uploadedContent.trim().length > 50) {
    context = uploadedContent.slice(0, 8000)
  }

  // 2. Try embeddings search
  if (!context) {
    try {
      const results = await searchCourseDocuments(topic || 'main concepts', courseId, userId, 12)
      context = results.map(r => r.content).join('\n\n')
    } catch {
      // search unavailable — fall through
    }
  }

  // 3. Fallback: fetch document summaries directly (same approach as revision sheet)
  if (!context) {
    try {
      const supabase = createServiceClient()
      const { data: docs } = await supabase
        .from('documents')
        .select('name, summary')
        .eq('course_id', courseId)
        .eq('user_id', userId)
        .limit(10)

      if (docs && docs.length > 0) {
        context = 'Course materials:\n' + docs.map((d: { name: string; summary?: string }) =>
          `${d.name}${d.summary ? ` — ${d.summary}` : ''}`
        ).join('\n\n')
      }
    } catch {
      // fall through to general knowledge
    }
  }

  // 4. Last resort: generate from general knowledge about the course/topic
  if (!context) {
    const subject = courseName || 'the course'
    const topicStr = topic ? `focused on: ${topic}` : 'covering core concepts'
    context = `Generate university-level quiz questions about ${subject} ${topicStr}.
Use your knowledge of this subject to create challenging, educational multiple-choice questions appropriate for a university student.`
  }

  return await claudeProvider.generateQuiz(context, count, difficulty, type)
}
