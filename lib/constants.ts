export const COURSE_COLORS = [
  '#6366f1', // indigo
  '#8b5cf6', // violet
  '#ec4899', // pink
  '#f59e0b', // amber
  '#10b981', // emerald
  '#3b82f6', // blue
  '#ef4444', // red
  '#14b8a6', // teal
]

export const COURSE_ICONS = ['📚', '🧬', '⚗️', '🔬', '💻', '📐', '🌍', '📊', '🎨', '📝']

export const IMPORTANCE_LEVELS = ['low', 'medium', 'high', 'critical'] as const

export const ASSIGNMENT_STATUSES = ['not_started', 'in_progress', 'ready', 'submitted'] as const

export const DIFFICULTY_LEVELS = ['easy', 'medium', 'hard'] as const

export const MAX_FILE_SIZE = 50 * 1024 * 1024 // 50MB

export const SUPPORTED_FILE_TYPES = {
  'application/pdf': ['.pdf'],
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
  'text/plain': ['.txt'],
}
