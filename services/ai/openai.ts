import type { AIProvider, DocumentAnalysis, AIAnswer, StudyPlan, QuizQuestion, AgentResponse, PanicPlan } from './provider'

const MODEL = 'gpt-4o'

async function generate(prompt: string, maxTokens = 1500, jsonMode = false): Promise<string> {
  const apiKey = process.env.OPENAI_API_KEY
  if (!apiKey) throw new Error('OPENAI_API_KEY is not configured')
  try {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [{ role: 'user', content: prompt }],
        max_tokens: maxTokens,
        temperature: 0.7,
        ...(jsonMode ? { response_format: { type: 'json_object' } } : {}),
      }),
    })
    if (!res.ok) return ''
    const data = await res.json()
    return data.choices?.[0]?.message?.content || ''
  } catch (err) {
    console.error('OpenAI generate error:', err)
    return ''
  }
}

function extractJSON(text: string): unknown {
  const jsonMatch = text.match(/```json\n?([\s\S]*?)\n?```/) || text.match(/(\{[\s\S]*\}|\[[\s\S]*\])/)
  if (jsonMatch) {
    try { return JSON.parse(jsonMatch[1] || jsonMatch[0]) } catch {}
  }
  try { return JSON.parse(text) } catch {}
  return null
}

export const openaiProvider: AIProvider = {
  async analyzeDocument(text, documentName) {
    const raw = await generate(`Analyze this academic document and return JSON only.

Document: ${documentName}
Content (first 4000 chars): ${text.slice(0, 4000)}

Return:
{
  "summary": "2-3 sentence overview",
  "topics": ["main topics covered"],
  "keyPoints": ["5-8 key points"],
  "pageCount": estimated_pages_number
}`, 1500, true)
    return (extractJSON(raw) as DocumentAnalysis) || { summary: documentName, topics: [], keyPoints: [], pageCount: 1 }
  },

  async answerQuestion(question, contextChunks, courseInfo) {
    const contextText = contextChunks.join('\n\n---\n\n')
    const raw = await generate(`You are an expert academic tutor. Answer thoroughly based on the provided course materials.

COURSE: ${courseInfo}

RELEVANT MATERIALS:
${contextText}

QUESTION: ${question}

Formatting rules:
- Use ## for sections, **bold** for key terms
- Use $...$ for inline math, $$...$$ on its own line for display equations. NEVER use \\( \\) or \\[ \\]
- For large formulas (fractions, integrals), always use $$ on its own line
- Use *** for separators, never ---
- Use numbered lists for steps, bullet points for concepts
- Keep paragraphs short (2-4 sentences)

Give a complete, well-structured answer with examples. Never cut off early.`, 2500)
    const type = contextChunks.length > 0 ? 'grounded' : 'general'
    return { answer: raw, sources: [], confidence: 'high', type } as AIAnswer
  },

  async generateStudyPlan(courseInfo, deadlines, progress) {
    const raw = await generate(`Create a realistic study plan. Return JSON only.

COURSES: ${courseInfo}
DEADLINES: ${deadlines}
PROGRESS: ${progress}

Return:
{
  "sessions": [
    {"title": "string", "duration": minutes, "focus": "what to study", "priority": 1-10}
  ],
  "rationale": "brief explanation",
  "totalHours": number
}`, 1500, true)
    return (extractJSON(raw) as StudyPlan) || { sessions: [], rationale: 'Could not generate plan', totalHours: 0 }
  },

  async generateQuiz(context, count, difficulty, type) {
    const raw = await generate(`Generate ${count} ${difficulty} quiz questions from this material. Return JSON only.

MATERIAL:
${context.slice(0, 6000)}

TYPE: ${type}

Return a JSON object with a "questions" array:
{
  "questions": [{
    "question": "string",
    "type": "multiple_choice",
    "options": ["A", "B", "C", "D"],
    "correctAnswer": "string",
    "explanation": "detailed explanation of why this is correct and others are wrong",
    "topic": "topic this tests"
  }]
}`, 4000, true)
    const parsed = extractJSON(raw) as { questions?: QuizQuestion[] } | QuizQuestion[] | null
    if (Array.isArray(parsed)) return parsed
    if (parsed && 'questions' in parsed && Array.isArray(parsed.questions)) return parsed.questions
    return []
  },

  async explainConcept(concept, context) {
    return generate(`Explain "${concept}" clearly for a university student.

CONTEXT FROM THEIR MATERIALS:
${context}

Formatting: Use **bold** for key terms, $...$ for inline math, $$...$$ on its own line for display equations. NEVER use \\( \\) or \\[ \\]. Use *** for separators, never ---. Use numbered lists for steps. Keep paragraphs short.

Give a clear, structured explanation with examples if helpful.`, 1000)
  },

  async prioritizeTasks(tasks, studentState) {
    return generate(`Given this student's state and tasks, determine the single most important thing they should do right now.

STUDENT STATE:
${studentState}

TASKS AND DEADLINES:
${tasks}

Give a focused, motivating recommendation:`, 1000)
  },

  async reschedulePlan(missedSession, remainingPlan) {
    return generate(`A student missed a study session. Suggest a compassionate adjustment to their plan.

MISSED: ${missedSession}
REMAINING PLAN: ${remainingPlan}

Be realistic and brief.`, 800)
  },

  async summarizeLecture(text) {
    return generate(`Summarize this lecture in 3-5 bullet points:\n\n${text.slice(0, 3000)}`, 500)
  },

  async academicAgent(messages, tools) {
    const prompt = messages.map(m => `${m.role}: ${m.content}`).join('\n')
    const toolsDesc = tools.map(t => `${t.name}: ${t.description}`).join('\n')
    const raw = await generate(`You are an academic AI agent with these tools:\n${toolsDesc}\n\nConversation:\n${prompt}\n\nRespond helpfully:`, 2000)
    return { content: raw, toolCalls: [] } as AgentResponse
  },

  async panicMode(situation, studentState) {
    const raw = await generate(`A student is in academic crisis and needs an emergency plan. Return JSON only.

SITUATION: ${situation}
STUDENT STATE: ${studentState}

IMPORTANT RULES:
- The "assessment" and "recoveryMessage" must be written directly TO the student using "you/your" (e.g. "You have 3 exams coming up..."), NOT about them in third person.
- The "emergencySchedule" times MUST start from the current time or later — never schedule anything in the past. Use the student's available hours starting NOW.

Return:
{
  "assessment": "honest 1-2 sentence assessment addressed to the student (use 'you')",
  "availableHours": number,
  "workloadHours": number,
  "canFinishEverything": boolean,
  "priorities": [
    {"rank": 1, "title": "task name", "course": "course", "reason": "why prioritized", "hours": number}
  ],
  "droppedItems": ["what to skip"],
  "emergencySchedule": [
    {"time": "8:00 PM", "task": "task name", "duration": 90, "priority": "critical|high|medium"}
  ],
  "recoveryMessage": "motivating but honest message addressed to the student (use 'you')"
}`, 3500, true)
    return (extractJSON(raw) as PanicPlan) || {
      assessment: 'Unable to analyze. Please try again.',
      availableHours: 0,
      workloadHours: 0,
      canFinishEverything: false,
      priorities: [],
      droppedItems: [],
      emergencySchedule: [],
      recoveryMessage: 'Take a breath. You can do this.',
    }
  },
}

/** Alias for backwards compatibility — all imports reference this name */
export const claudeProvider = openaiProvider
