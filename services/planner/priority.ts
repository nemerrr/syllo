import { daysUntil, urgencyFromDays } from '@/lib/utils'

export interface PrioritizableItem {
  id: string
  title: string
  course: string
  type: 'exam' | 'assignment' | 'study' | 'review'
  dueDate: string
  estimatedHours: number
  importance: number    // 0-100
  difficulty: number    // 0-100
  progress: number      // 0-100
  weight?: number       // exam weight %
}

export interface PrioritizedItem extends PrioritizableItem {
  priorityScore: number
  urgency: number
  label: 'low' | 'medium' | 'high' | 'critical'
  daysLeft: number
  breakdown: {
    urgency: number
    importance: number
    difficulty: number
    completion: number
  }
}

export function prioritizeItems(items: PrioritizableItem[]): PrioritizedItem[] {
  const scored = items.map(item => {
    const daysLeft = daysUntil(item.dueDate)
    const urgency = urgencyFromDays(daysLeft)
    const completion = 100 - item.progress
    const examBonus = item.type === 'exam' ? 15 : 0

    const score = Math.round(
      urgency * 0.35 +
      item.importance * 0.25 +
      item.difficulty * 0.15 +
      completion * 0.15 +
      examBonus * 0.1
    )

    let label: 'low' | 'medium' | 'high' | 'critical' = 'low'
    if (score >= 85) label = 'critical'
    else if (score >= 70) label = 'high'
    else if (score >= 50) label = 'medium'

    return {
      ...item,
      priorityScore: score,
      urgency,
      label,
      daysLeft,
      breakdown: {
        urgency: Math.round(urgency),
        importance: item.importance,
        difficulty: item.difficulty,
        completion: Math.round(completion)
      }
    }
  })

  return scored.sort((a, b) => b.priorityScore - a.priorityScore)
}

export function generateDailyPlan(
  items: PrioritizedItem[],
  availableMinutes: number
): { item: PrioritizedItem; allocatedMinutes: number }[] {
  const plan: { item: PrioritizedItem; allocatedMinutes: number }[] = []
  let remainingMinutes = availableMinutes

  for (const item of items) {
    if (remainingMinutes <= 0) break
    const needed = item.estimatedHours * 60
    const allocated = Math.min(needed, remainingMinutes, 90) // max 90min per session
    if (allocated >= 20) {
      plan.push({ item, allocatedMinutes: allocated })
      remainingMinutes -= allocated + 15 // 15min break
    }
  }

  return plan
}
