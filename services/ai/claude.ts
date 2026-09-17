import Anthropic from '@anthropic-ai/sdk'
import type { AIProvider, DocumentAnalysis, AIAnswer, StudyPlan, QuizQuestion, AgentMessage, AgentTool, AgentResponse, PanicPlan } from './provider'

function getClient() {
  return new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })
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
    const client = getClient()
    const response = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 1024,
      messages: [{
        role: 'user',
        content: `Analyze this academic document and return JSON only.

Document: ${documentName}
Content (first 4000 chars): ${text.slice(0, 4000)}

Return:
{
  "summary": "2-3 sentence overview",
  "topics": ["main topics covered"],
  "keyPoints": ["5-8 key points"],
  "pageCount": estimated_pages_number
}`
      }]
    })
    const raw = response.content[0].type === 'text' ? response.content[0].text : ''
    return (extractJSON(raw) as DocumentAnalysis) || { summary: documentName, topics: [], keyPoints: [], pageCount: 1 }
  },

  async answerQuestion(question, contextChunks, courseInfo) {
    const client = getClient()
    const contextText = contextChunks.join('\n\n---\n\n')
    const response = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 1500,
      messages: [{
        role: 'user',
        content: `You are an academic tutor. Answer based on the provided course materials.

COURSE: ${courseInfo}

RELEVANT MATERIALS:
${contextText}

QUESTION: ${question}

Rules:
- If the answer is in the materials, cite them explicitly ("According to Lecture 6...")
- If using general knowledge, say "Based on general knowledge..."
- If uncertain, say so
- Be educational and clear

Answer:`
      }]
    })
    const answer = response.content[0].type === 'text' ? response.content[0].text : ''
    const type = contextChunks.length > 0 ? 'grounded' : 'general'
    return { answer, sources: [], confidence: 'high', type }
  },

  async generateStudyPlan(courseInfo, deadlines, progress) {
    const client = getClient()
    const response = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 1500,
      messages: [{
        role: 'user',
        content: `Create a realistic study plan. Return JSON only.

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
}`
      }]
    })
    const raw = response.content[0].type === 'text' ? response.content[0].text : ''
    return (extractJSON(raw) as StudyPlan) || { sessions: [], rationale: 'Could not generate plan', totalHours: 0 }
  },

  async generateQuiz(context, count, difficulty, type) {
    const client = getClient()
    const response = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 3000,
      messages: [{
        role: 'user',
        content: `Generate ${count} ${difficulty} quiz questions from this material. Return JSON array only.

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
}]`
      }]
    })
    const raw = response.content[0].type === 'text' ? response.content[0].text : ''
    return (extractJSON(raw) as QuizQuestion[]) || []
  },

  async explainConcept(concept, context) {
    const client = getClient()
    const response = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 1000,
      messages: [{
        role: 'user',
        content: `Explain "${concept}" clearly for a university student.

CONTEXT FROM THEIR MATERIALS:
${context}

Give a clear, structured explanation with examples if helpful.`
      }]
    })
    return response.content[0].type === 'text' ? response.content[0].text : ''
  },

  async prioritizeTasks(tasks, studentState) {
    const client = getClient()
    const response = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 1000,
      messages: [{
        role: 'user',
        content: `Given this student's state and tasks, determine the single most important thing they should do right now. Be specific and motivating.

STUDENT STATE:
${studentState}

TASKS AND DEADLINES:
${tasks}

Return a focused recommendation with:
1. What to do (specific task, course, chapter)
2. Why this is the priority
3. How long it will take
4. Start instruction`
      }]
    })
    return response.content[0].type === 'text' ? response.content[0].text : ''
  },

  async reschedulePlan(missedSession, remainingPlan) {
    const client = getClient()
    const response = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 800,
      messages: [{
        role: 'user',
        content: `A student missed a study session. Suggest a compassionate adjustment to their plan.

MISSED: ${missedSession}
REMAINING PLAN: ${remainingPlan}

Be realistic. Don't overload them. Explain the adjustment briefly.`
      }]
    })
    return response.content[0].type === 'text' ? response.content[0].text : ''
  },

  async summarizeLecture(text) {
    const client = getClient()
    const response = await client.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 500,
      messages: [{
        role: 'user',
        content: `Summarize this lecture in 3-5 bullet points:\n\n${text.slice(0, 3000)}`
      }]
    })
    return response.content[0].type === 'text' ? response.content[0].text : ''
  },

  async academicAgent(messages, tools) {
    const client = getClient()
    const response = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 2000,
      tools: tools.map(t => ({
        name: t.name,
        description: t.description,
        input_schema: t.input_schema as Anthropic.Tool['input_schema']
      })),
      messages: messages.map(m => ({ role: m.role, content: m.content }))
    })

    const content = response.content
    const textContent = content.find(c => c.type === 'text')
    const toolUse = content.filter(c => c.type === 'tool_use')

    return {
      content: textContent?.type === 'text' ? textContent.text : '',
      toolCalls: toolUse.map(t => t.type === 'tool_use' ? { name: t.name, input: t.input } : null).filter(Boolean) as AgentResponse['toolCalls']
    }
  },

  async panicMode(situation, studentState) {
    const client = getClient()
    const response = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 2000,
      messages: [{
        role: 'user',
        content: `A student is in academic crisis and needs an emergency plan. Return JSON only.

SITUATION: ${situation}
STUDENT STATE: ${studentState}

Be realistic, compassionate, and practical. Don't pretend they can do the impossible.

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
}`
      }]
    })
    const raw = response.content[0].type === 'text' ? response.content[0].text : ''
    return (extractJSON(raw) as PanicPlan) || {
      assessment: 'Unable to analyze. Please try again.',
      availableHours: 0,
      workloadHours: 0,
      canFinishEverything: false,
      priorities: [],
      droppedItems: [],
      emergencySchedule: [],
      recoveryMessage: 'Take a breath. You can do this.'
    }
  }
}
