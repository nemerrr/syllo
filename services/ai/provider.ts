export interface AIProvider {
  analyzeDocument(text: string, documentName: string): Promise<DocumentAnalysis>
  answerQuestion(question: string, context: string[], courseInfo: string): Promise<AIAnswer>
  generateStudyPlan(courseInfo: string, deadlines: string, progress: string): Promise<StudyPlan>
  generateQuiz(context: string, count: number, difficulty: string, type: string): Promise<QuizQuestion[]>
  explainConcept(concept: string, context: string): Promise<string>
  prioritizeTasks(tasks: string, studentState: string): Promise<string>
  reschedulePlan(missedSession: string, remainingPlan: string): Promise<string>
  summarizeLecture(text: string): Promise<string>
  academicAgent(messages: AgentMessage[], tools: AgentTool[]): Promise<AgentResponse>
  panicMode(situation: string, studentState: string): Promise<PanicPlan>
}

export interface DocumentAnalysis {
  summary: string
  topics: string[]
  keyPoints: string[]
  pageCount: number
}

export interface AIAnswer {
  answer: string
  sources: AnswerSource[]
  confidence: 'high' | 'medium' | 'low'
  type: 'grounded' | 'general' | 'uncertain'
}

export interface AnswerSource {
  documentName: string
  courseName: string
  pageNumber: number
  documentId: string
  excerpt: string
}

export interface StudyPlan {
  sessions: PlannedSession[]
  rationale: string
  totalHours: number
}

export interface PlannedSession {
  title: string
  duration: number
  focus: string
  priority: number
}

export interface QuizQuestion {
  question: string
  type: 'multiple_choice' | 'true_false' | 'short_answer'
  options?: string[]
  correctAnswer: string
  explanation: string
  topic: string
}

export interface AgentMessage {
  role: 'user' | 'assistant'
  content: string
}

export interface AgentTool {
  name: string
  description: string
  input_schema: Record<string, unknown>
}

export interface AgentResponse {
  content: string
  toolCalls?: ToolCall[]
}

export interface ToolCall {
  name: string
  input: unknown
}

export interface PanicPlan {
  assessment: string
  availableHours: number
  workloadHours: number
  canFinishEverything: boolean
  priorities: PanicPriority[]
  droppedItems: string[]
  emergencySchedule: EmergencyBlock[]
  recoveryMessage: string
}

export interface PanicPriority {
  rank: number
  title: string
  course: string
  reason: string
  hours: number
}

export interface EmergencyBlock {
  time: string
  task: string
  duration: number
  priority: 'critical' | 'high' | 'medium'
}
