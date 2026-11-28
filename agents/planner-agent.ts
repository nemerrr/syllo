import { openaiProvider as claudeProvider } from '@/services/ai/openai'
import { prioritizeItems, generateDailyPlan, type PrioritizableItem } from '@/services/planner/priority'

interface PlannerInput {
  courses: Array<{ id: string; name: string; difficulty: string; weekly_hours: number }>
  assignments: Array<{
    title: string
    due_date: string
    estimated_hours: number
    importance: string
    status: string
    course_id?: string
  }>
  exams: Array<{
    title: string
    exam_date: string
    weight: number
    preparation_hours: number
  }>
  dailyHours: number
  sessionLength: number
}

export async function generateStudyPlan(input: PlannerInput) {
  const { courses, assignments, exams, dailyHours, sessionLength } = input

  const items: PrioritizableItem[] = [
    ...assignments
      .filter(a => a.status !== 'submitted')
      .map(a => ({
        id: Math.random().toString(),
        title: a.title,
        course: courses.find(c => c.id === a.course_id)?.name || 'Unknown',
        type: 'assignment' as const,
        dueDate: a.due_date,
        estimatedHours: a.estimated_hours || 2,
        importance: a.importance === 'critical' ? 100 : a.importance === 'high' ? 75 : a.importance === 'medium' ? 50 : 25,
        difficulty: 50,
        progress: a.status === 'in_progress' ? 40 : 0,
      })),
    ...exams.map(e => ({
      id: Math.random().toString(),
      title: e.title,
      course: 'Exam',
      type: 'exam' as const,
      dueDate: e.exam_date,
      estimatedHours: e.preparation_hours || 10,
      importance: 90,
      difficulty: 70,
      progress: 0,
      weight: e.weight,
    }))
  ]

  const prioritized = prioritizeItems(items)
  const availableMinutes = dailyHours * 60
  const plan = generateDailyPlan(prioritized, availableMinutes)

  const courseInfo = courses.map(c => `${c.name} (${c.difficulty}, ${c.weekly_hours}h/week)`).join(', ')
  const deadlinesText = prioritized.slice(0, 5).map(i => `${i.title}: ${i.daysLeft} days`).join(', ')
  const progressText = 'No historical data available'

  const aiPlan = await claudeProvider.generateStudyPlan(courseInfo, deadlinesText, progressText)

  return {
    aiPlan,
    prioritizedItems: prioritized,
    dailyPlan: plan,
    sessionLength,
  }
}
