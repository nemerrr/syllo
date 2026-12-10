export interface User {
  id: string
  email: string
  created_at: string
}

export interface StudentProfile {
  id: string
  user_id: string
  full_name: string
  university: string
  major: string
  year: number
  semester: string
  study_preferences: StudyPreferences
  onboarding_completed?: boolean
  created_at: string
  updated_at: string
}

export interface StudyPreferences {
  preferred_times: string[]  // ['morning', 'evening']
  session_length: number     // minutes
  break_length: number       // minutes
  daily_hours: number
}

export interface Course {
  id: string
  user_id: string
  name: string
  code: string
  professor: string
  semester: string
  credits: number
  color: string
  icon: string
  target_grade: string
  difficulty: 'easy' | 'medium' | 'hard'
  weekly_hours: number
  exam_dates: ExamDate[]
  is_active: boolean
  created_at: string
}

export interface ExamDate {
  title: string
  date: string
  weight: number
}

export interface Document {
  id: string
  user_id: string
  course_id: string
  name: string
  file_path: string
  file_type: string
  file_size: number
  status: 'uploading' | 'processing' | 'ready' | 'error'
  page_count: number
  summary: string | null
  created_at: string
}

export interface DocumentChunk {
  id: string
  document_id: string
  course_id: string
  content: string
  page_number: number
  chunk_index: number
  embedding: number[]
  metadata: Record<string, any>
  created_at: string
}

export interface Assignment {
  id: string
  user_id: string
  course_id: string
  title: string
  description: string
  due_date: string
  estimated_hours: number
  importance: 'low' | 'medium' | 'high' | 'critical'
  status: 'not_started' | 'in_progress' | 'ready' | 'submitted'
  notes: string
  created_at: string
}

export interface Exam {
  id: string
  user_id: string
  course_id: string
  title: string
  exam_date: string
  weight: number
  topics: string[]
  preparation_hours: number
  status: 'upcoming' | 'completed'
  score: number | null
}

export interface Task {
  id: string
  user_id: string
  course_id: string | null
  title: string
  description: string
  task_type: 'study' | 'assignment' | 'exam_prep' | 'review' | 'other'
  priority_score: number
  urgency: number
  difficulty: number
  importance: number
  estimated_minutes: number
  due_date: string | null
  completed: boolean
  created_at: string
}

export interface StudySession {
  id: string
  user_id: string
  course_id: string
  task_id: string | null
  title: string
  scheduled_start: string
  scheduled_end: string
  actual_start: string | null
  actual_end: string | null
  status: 'planned' | 'in_progress' | 'completed' | 'missed'
  notes: string
  topics_covered: string[]
}

export interface Quiz {
  id: string
  user_id: string
  course_id: string
  title: string
  question_count: number
  difficulty: 'easy' | 'medium' | 'hard' | 'exam'
  question_types: string[]
  created_at: string
}

export interface QuizQuestion {
  id: string
  quiz_id: string
  question: string
  type: 'multiple_choice' | 'true_false' | 'short_answer'
  options: string[] | null
  correct_answer: string
  explanation: string
  source_document_id: string | null
  source_page: number | null
  topic: string
}

export interface QuizAttempt {
  id: string
  user_id: string
  quiz_id: string
  answers: Record<string, string>
  score: number
  weak_topics: string[]
  completed_at: string
}

export interface AIMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  sources?: Source[]
  created_at: string
}

export interface Source {
  document_name: string
  course_name: string
  page_number: number
  document_id: string
}

export interface PriorityScore {
  overall: number
  urgency: number
  difficulty: number
  importance: number
  preparation: number
  label: 'low' | 'medium' | 'high' | 'critical'
  reason: string
}
