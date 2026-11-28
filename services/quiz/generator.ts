import { openaiProvider as claudeProvider } from '@/services/ai/openai'
import { searchCourseDocuments } from '@/services/search/retrieval'

export async function generateQuizFromCourse(
  courseId: string,
  userId: string,
  topic: string,
  count: number,
  difficulty: string,
  type: string,
  courseName?: string
) {
  // Try to search uploaded documents first
  let context = ''
  try {
    const results = await searchCourseDocuments(topic || 'main concepts', courseId, userId, 12)
    context = results.map(r => r.content).join('\n\n')
  } catch {
    // search unavailable — fall through to general knowledge
  }

  // If no uploaded materials, generate from general knowledge about the course/topic
  if (!context) {
    const subject = courseName || 'the course'
    const topicStr = topic ? `focused on: ${topic}` : 'covering core concepts'
    context = `Generate university-level quiz questions about ${subject} ${topicStr}.
Use your knowledge of this subject to create challenging, educational multiple-choice questions appropriate for a university student.`
  }

  return await claudeProvider.generateQuiz(context, count, difficulty, type)
}
