import type { AIProvider, DocumentAnalysis, AIAnswer, StudyPlan, QuizQuestion, AgentResponse, PanicPlan } from './provider'

const MODEL = 'gemini-1.5-flash-latest'

async function generate(prompt: string, maxTokens = 1000): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) return ''
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1/models/${MODEL}:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { maxOutputTokens: maxTokens },
      }),
    }
  )
  if (!res.ok) return ''
  const data = await res.json()
  return data.candidates?.[0]?.content?.parts?.[0]?.text || ''
}

function extractJSON(text: string): unknown {
  const jsonMatch = text.match(/```json\n?([\s\S]*?)\n?```/) || text.match(/(\{[\s\S]*\}|\[[\s\S]*\])/)
  if (jsonMatch) {
    try { return JSON.parse(jsonMatch[1] || jsonMatch[0]) } catch {}
  }
  try { return JSON.parse(text) } catch {}
  return null
}

export const claudeProvider: AIProvider = {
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
}`, 1024)
    return (extractJSON(raw) as DocumentAnalysis) || { summary: documentName, topics: [], keyPoints: [], pageCount: 1 }
  },

  async answerQuestion(question, contextChunks, courseInfo) {
    const contextText = contextChunks.join('\n\n---\n\n')
    const raw = await generate(`You are an academic tutor. Answer based on the provided course materials.

COURSE: ${courseInfo}

RELEVANT MATERIALS:
${contextText}

QUESTION: ${question}

Rules:
- If the answer is in the materials, cite them explicitly
- If using general knowledge, say "Based on general knowledge..."
- If uncertain, say so
- Be educational and clear

Answer:`, 1500)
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
}`, 1500)
    return (extractJSON(raw) as StudyPlan) || { sessions: [], rationale: 'Could not generate plan', totalHours: 0 }
  },

  async generateQuiz(context, count, difficulty, type) {
    const raw = await generate(`Generate ${count} ${difficulty} quiz questions from this material. Return JSON array only.

MATERIAL:
${context.slice(0, 5000)}

TYPE: ${type}

Return array:
[{
  "question": "string",
  "type": "multiple_choice|true_false|short_answer",
  "options": ["A", "B", "C", "D"] or null,
  "correctAnswer": "string",
  "explanation": "why this is correct",
  "topic": "topic this tests"
}]`, 3000)
    return (extractJSON(raw) as QuizQuestion[]) || []
  },

  async explainConcept(concept, context) {
    return generate(`Explain "${concept}" clearly for a university student.

CONTEXT FROM THEIR MATERIALS:
${context}

Give a clear, structured explanation with examples if helpful.`, 1000)
  },

  async prioritizeTasks(tasks, studentState) {
    return generate(`Given this student's state and tasks, determine the single most important thing they should do right now. Be specific and motivating.

STUDENT STATE:
${studentState}

TASKS AND DEADLINES:
${tasks}

Return a focused recommendation with:
1. What to do (specific task, course, chapter)
2. Why this is the priority
3. How long it will take
4. Start instruction`, 1000)
  },

  async reschedulePlan(missedSession, remainingPlan) {
    return generate(`A student missed a study session. Suggest a compassionate adjustment to their plan.

MISSED: ${missedSession}
REMAINING PLAN: ${remainingPlan}

Be realistic. Don't overload them. Explain the adjustment briefly.`, 800)
  },

  async summarizeLecture(text) {
    return generate(`Summarize this lecture in 3-5 bullet points:\n\n${text.slice(0, 3000)}`, 500)
  },

  async academicAgent(messages, tools) {
    // Gemini doesn't use tool_use the same way — simplified to text-only for now
    const prompt = messages.map(m => `${m.role}: ${m.content}`).join('\n')
    const toolsDesc = tools.map(t => `${t.name}: ${t.description}`).join('\n')
    const raw = await generate(`You are an academic AI agent with these tools available:\n${toolsDesc}\n\nConversation:\n${prompt}\n\nRespond helpfully:`, 2000)
    return { content: raw, toolCalls: [] } as AgentResponse
  },

  async panicMode(situation, studentState) {
    const raw = await generate(`A student is in academic crisis and needs an emergency plan. Return JSON only.

SITUATION: ${situation}
STUDENT STATE: ${studentState}

Be realistic, compassionate, and practical.

Return:
{
  "assessment": "honest 1-2 sentence assessment",
  "availableHours": number,
  "workloadHours": number,
  "canFinishEverything": boolean,
  "priorities": [
    {"rank": 1, "title": "task name", "course": "course", "reason": "why prioritized", "hours": number}
  ],
  "droppedItems": ["what we're skipping tonight"],
  "emergencySchedule": [
    {"time": "8:00 PM", "task": "task name", "duration": 90, "priority": "critical|high|medium"}
  ],
  "recoveryMessage": "motivating but honest message"
}`, 2000)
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
