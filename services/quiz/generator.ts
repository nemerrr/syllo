import { claudeProvider } from '@/services/ai/claude'
import { searchCourseDocuments } from '@/services/search/retrieval'

export async function generateQuizFromCourse(
  courseId: string,
  userId: string,
  topic: string,
  count: number,
  difficulty: string,
  type: string
) {
  const results = await searchCourseDocuments(topic || 'main concepts', courseId, userId, 12)
  const context = results.map(r => r.content).join('\n\n')

  if (!context) {
    return []
  }

  return await claudeProvider.generateQuiz(context, count, difficulty, type)
}
