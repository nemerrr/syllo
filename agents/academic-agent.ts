import { openaiProvider as claudeProvider } from '@/services/ai/openai'
import { prioritizeItems, type PrioritizableItem } from '@/services/planner/priority'

interface StudentData {
  profile: {
    full_name: string
    university: string
    major: string
    year: number
    study_preferences: {
      daily_hours: number
      session_length: number
    }
  } | null
  courses: Array<{ id: string; name: string; code: string; difficulty: string }>
  assignments: Array<{
    title: string
    due_date: string
    estimated_hours: number
    importance: string
    status: string
    courses?: { name: string }
  }>
  exams: Array<{
    title: string
    exam_date: string
    weight: number
    preparation_hours: number
    courses?: { name: string }
  }>
  sessions: Array<{
    title: string
    scheduled_start: string
    scheduled_end: string
    status: string
  }>
}

export async function runAcademicAgent(studentData: StudentData) {
  const { profile, courses, assignments, exams, sessions } = studentData

  // Build prioritizable items from assignments + exams
  const items: PrioritizableItem[] = [
    ...assignments
      .filter(a => a.status !== 'submitted')
      .map(a => ({
        id: Math.random().toString(),
        title: a.title,
        course: (a.courses as { name: string } | undefined)?.name || 'Unknown',
        type: 'assignment' as const,
        dueDate: a.due_date,
        estimatedHours: a.estimated_hours || 2,
        importance: a.importance === 'critical' ? 100 : a.importance === 'high' ? 75 : a.importance === 'medium' ? 50 : 25,
        difficulty: 50,
        progress: a.status === 'in_progress' ? 40 : a.status === 'ready' ? 80 : 0,
      })),
    ...exams.map(e => ({
      id: Math.random().toString(),
      title: e.title,
      course: (e.courses as { name: string } | undefined)?.name || 'Unknown',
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
  const top5 = prioritized.slice(0, 5)

  const studentState = `
Student: ${profile?.full_name || 'Student'}
University: ${profile?.university || 'Unknown'}
Major: ${profile?.major || 'Unknown'}
Year: ${profile?.year || 1}
Daily study hours available: ${profile?.study_preferences?.daily_hours || 4}
Active courses: ${courses.length}
Today's sessions: ${sessions.filter(s => s.status === 'planned').length} planned
`

  const tasksText = top5.map((t, i) =>
    `${i + 1}. [${t.label.toUpperCase()}] ${t.title} (${t.course}) - ${t.daysLeft} days left - Priority: ${t.priorityScore}/100`
  ).join('\n')

  const recommendation = await claudeProvider.prioritizeTasks(tasksText, studentState)

  return {
    recommendation,
    prioritizedItems: top5,
    totalItems: items.length,
  }
}
