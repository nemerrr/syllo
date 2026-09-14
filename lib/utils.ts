import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDate(date: string | Date) {
  return new Date(date).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric'
  })
}

export function daysUntil(date: string | Date) {
  const now = new Date()
  const target = new Date(date)
  const diff = target.getTime() - now.getTime()
  return Math.ceil(diff / (1000 * 60 * 60 * 24))
}

export function formatMinutes(minutes: number) {
  if (minutes < 60) return `${minutes}m`
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return m > 0 ? `${h}h ${m}m` : `${h}h`
}

export function urgencyFromDays(days: number): number {
  if (days <= 0) return 100
  if (days <= 1) return 95
  if (days <= 2) return 85
  if (days <= 3) return 75
  if (days <= 5) return 60
  if (days <= 7) return 45
  if (days <= 14) return 25
  return 10
}

export function calculatePriorityScore(params: {
  daysUntilDue: number
  difficulty: number  // 0-100
  importance: number  // 0-100
  currentProgress: number  // 0-100
  estimatedHours: number
}): number {
  const urgency = urgencyFromDays(params.daysUntilDue)
  const completion = 100 - params.currentProgress
  return Math.round(
    urgency * 0.35 +
    params.difficulty * 0.2 +
    params.importance * 0.3 +
    completion * 0.15
  )
}
