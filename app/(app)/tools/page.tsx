'use client'

import { useState, useEffect, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'
import { BookOpen, Brain, PenLine, ChevronRight, Loader2, CheckCircle2, XCircle, RotateCcw, Download, Sparkles, Paperclip, X as XIcon, ImageIcon, FileText } from 'lucide-react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

interface Course { id: string; name: string; code?: string; color?: string; icon?: string }
interface Exam { id: string; title: string; exam_date: string }
interface Assignment { id: string; title: string; due_date: string; description?: string }
interface QuizQuestion {
  question: string
  type: string
  options?: string[]
  correct_answer: string
  explanation?: string
  topic?: string
}

type Tool = 'revision' | 'quiz' | 'assignment'

export default function ToolsPage() {
  const [courses, setCourses] = useState<Course[]>([])
  const [exams, setExams] = useState<Exam[]>([])
  const [assignments, setAssignments] = useState<Assignment[]>([])
  const [activeTool, setActiveTool] = useState<Tool>('revision')
  const [selectedCourse, setSelectedCourse] = useState('')
  const [selectedExam, setSelectedExam] = useState('')
  const [selectedAssignment, setSelectedAssignment] = useState('')
  const [topic, setTopic] = useState('')
  const [loading, setLoading] = useState(false)

  // Revision sheet state
  const [revisionText, setRevisionText] = useState('')
  const [revisionDone, setRevisionDone] = useState(false)

  // Quiz state
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([])
  const [quizIndex, setQuizIndex] = useState(0)
  const [quizAnswer, setQuizAnswer] = useState('')
  const [quizAnswered, setQuizAnswered] = useState(false)
  const [quizScore, setQuizScore] = useState(0)
  const [quizDone, setQuizDone] = useState(false)
  const [quizCount, setQuizCount] = useState(5)
  const [quizError, setQuizError] = useState('')
  const [quizTopicResults, setQuizTopicResults] = useState<Record<string, { correct: number; total: number }>>({})

  // Assignment helper state
  const [assignmentMessages, setAssignmentMessages] = useState<{ role: string; content: string }[]>([])
  const [assignmentInput, setAssignmentInput] = useState('')
  const [streamText, setStreamText] = useState('')
  const [attachmentText, setAttachmentText] = useState('')
  const [attachmentName, setAttachmentName] = useState('')
  const [attachmentLoading, setAttachmentLoading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const chatEndRef = useRef<HTMLDivElement>(null)

  // Normalize AI response so ReactMarkdown renders headings/bold correctly
  function fixMarkdown(text: string): string {
    return text
      .replace(/([^\n])(#{1,6} )/g, '$1\n\n$2')   // newline before headings
      .replace(/([^\n])(\*\*[A-Z0-9])/g, '$1\n\n$2') // newline before bold answers
      .replace(/\n{3,}/g, '\n\n')                    // collapse triple newlines
      .trim()
  }

  useEffect(() => {
    const supabase = createClient()
    supabase.from('courses').select('id,name,code,color,icon').eq('is_active', true).then(({ data }) => {
      const list = data || []
      setCourses(list)
      const firstId = list[0]?.id
      if (!firstId) return
      setSelectedCourse(firstId)
      // Load exams + assignments in parallel immediately (no second useEffect waterfall)
      Promise.all([
        supabase.from('exams').select('id,title,exam_date').eq('course_id', firstId).eq('status', 'upcoming').order('exam_date'),
        supabase.from('assignments').select('id,title,due_date,description').eq('course_id', firstId).neq('status', 'submitted').order('due_date'),
      ]).then(([e, a]) => {
        setExams(e.data || [])
        setAssignments(a.data || [])
        setSelectedExam(e.data?.[0]?.id || '')
        setSelectedAssignment(a.data?.[0]?.id || '')
      })
    })
  }, [])

  useEffect(() => {
    if (!selectedCourse) return
    const supabase = createClient()
    Promise.all([
      supabase.from('exams').select('id,title,exam_date').eq('course_id', selectedCourse).eq('status', 'upcoming').order('exam_date'),
      supabase.from('assignments').select('id,title,due_date,description').eq('course_id', selectedCourse).neq('status', 'submitted').order('due_date'),
    ]).then(([e, a]) => {
      setExams(e.data || [])
      setAssignments(a.data || [])
      setSelectedExam(e.data?.[0]?.id || '')
      setSelectedAssignment(a.data?.[0]?.id || '')
    })
  }, [selectedCourse])

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [assignmentMessages, streamText])

  async function generateRevision() {
    setLoading(true)
    setRevisionText('')
    setRevisionDone(false)
    try {
      const res = await fetch('/api/ai/revision', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ courseId: selectedCourse, examId: selectedExam || undefined, topic }),
      })
      if (!res.ok || !res.body) {
        const err = await res.json().catch(() => ({ error: 'Failed to generate' }))
        setRevisionText(`Error: ${err.error || 'Failed to generate revision sheet'}`)
        setLoading(false)
        return
      }
      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() || ''
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const json = JSON.parse(line.slice(6))
              if (json.text) setRevisionText(prev => prev + json.text)
              if (json.error) setRevisionText(prev => prev + `\n\nError: ${json.error}`)
              if (json.type === 'done') setRevisionDone(true)
            } catch {}
          }
        }
      }
    } catch {
      setRevisionText('Connection error. Please try again.')
    }
    setLoading(false)
    setRevisionDone(true)
  }

  async function generateQuiz() {
    setLoading(true)
    setQuizQuestions([])
    setQuizIndex(0)
    setQuizAnswer('')
    setQuizAnswered(false)
    setQuizScore(0)
    setQuizDone(false)
    setQuizError('')
    setQuizTopicResults({})
    try {
      const res = await fetch('/api/ai/quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ courseId: selectedCourse, topic, count: quizCount, difficulty: 'medium', type: 'multiple_choice' }),
      })
      const data = await res.json()
      if (!res.ok || data.error) {
        setQuizError(data.error || 'Failed to generate quiz. Please try again.')
      } else {
        setQuizQuestions(data.questions || [])
      }
    } catch {
      setQuizError('Connection error. Please try again.')
    }
    setLoading(false)
  }

  function answerQuiz(answer: string) {
    if (quizAnswered) return
    setQuizAnswer(answer)
    setQuizAnswered(true)
    const correct = quizQuestions[quizIndex]?.correct_answer
    const isCorrect = answer === correct
    if (isCorrect) setQuizScore(s => s + 1)

    const currentQ = quizQuestions[quizIndex]
    const topic = currentQ?.topic || 'General'
    setQuizTopicResults(prev => ({
      ...prev,
      [topic]: {
        correct: (prev[topic]?.correct || 0) + (isCorrect ? 1 : 0),
        total: (prev[topic]?.total || 0) + 1,
      },
    }))
  }

  function nextQuestion() {
    if (quizIndex + 1 >= quizQuestions.length) {
      // Calculate final score including current answer
      const finalScore = quizScore
      const finalTotal = quizQuestions.length
      saveQuizAttemptFn(finalScore, finalTotal, quizTopicResults)
      setQuizDone(true)
    } else {
      setQuizIndex(i => i + 1)
      setQuizAnswer('')
      setQuizAnswered(false)
    }
  }

  function resetQuiz() {
    setQuizQuestions([])
    setQuizIndex(0)
    setQuizAnswer('')
    setQuizAnswered(false)
    setQuizScore(0)
    setQuizDone(false)
    setQuizError('')
    setQuizTopicResults({})
  }

  async function saveQuizAttemptFn(
    finalScore: number,
    finalTotal: number,
    topicResults: Record<string, { correct: number; total: number }>
  ) {
    await fetch('/api/quiz-attempts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        course_id: selectedCourse,
        score: finalTotal > 0 ? Math.round((finalScore / finalTotal) * 100) : 0,
        correct_count: finalScore,
        total_count: finalTotal,
        topic_scores: topicResults,
      }),
    }).catch(() => {}) // silent fail — don't break UI
  }

  async function handleFileAttach(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    e.target.value = ''
    setAttachmentLoading(true)
    setAttachmentName(file.name)

    try {
      if (file.type.startsWith('image/')) {
        // Read as base64 and send to vision API
        const reader = new FileReader()
        reader.onload = async (ev) => {
          const dataUrl = ev.target?.result as string
          const base64 = dataUrl.split(',')[1]
          const res = await fetch('/api/ai/read-image', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ image: base64, mimeType: file.type }),
          })
          const data = await res.json()
          if (data.text) {
            setAttachmentText(data.text)
          } else {
            setAttachmentName('')
            alert('Could not read the image. Please try a clearer photo.')
          }
          setAttachmentLoading(false)
        }
        reader.readAsDataURL(file)
      } else {
        // Plain text / markdown / other text files
        const reader = new FileReader()
        reader.onload = (ev) => {
          setAttachmentText(ev.target?.result as string || '')
          setAttachmentLoading(false)
        }
        reader.readAsText(file)
      }
    } catch {
      setAttachmentName('')
      setAttachmentLoading(false)
    }
  }

  async function sendAssignmentMessage(e: React.FormEvent) {
    e.preventDefault()
    if ((!assignmentInput.trim() && !attachmentText) || loading) return
    const assignment = assignments.find(a => a.id === selectedAssignment)
    const course = courses.find(c => c.id === selectedCourse)
    const userMsg = assignmentInput.trim() || (attachmentName ? `I've uploaded "${attachmentName}" — please help me with this assignment.` : '')
    setAssignmentInput('')
    // Clear attachment chip after send
    setAttachmentName('')
    const capturedAttachmentText = attachmentText
    setAttachmentText('')
    const newMessages = [...assignmentMessages, { role: 'user', content: userMsg }]
    setAssignmentMessages(newMessages)
    setLoading(true)
    setStreamText('')

    const systemContext = `You are an expert academic tutor helping a student with their assignment.
Course: ${course?.name || 'Unknown'}
Assignment: ${assignment?.title || 'General help'}
${assignment?.description ? `Description: ${assignment.description}` : ''}
${assignment?.due_date ? `Due: ${new Date(assignment.due_date).toLocaleDateString()}` : ''}
${capturedAttachmentText ? `\n--- ASSIGNMENT DOCUMENT (uploaded by student) ---\n${capturedAttachmentText.slice(0, 4000)}\n---` : ''}

Help the student understand the topic, develop their ideas, and improve their work.
- Ask clarifying questions to understand what they need
- Guide them to think critically rather than just giving answers
- Help with structure, arguments, research direction
- Provide examples and explain concepts clearly
- Be encouraging and supportive

IMPORTANT: Format every response with proper markdown — use ## for section headers, put each question/answer on its own line with a blank line between them, and use bullet points for lists. Never put multiple questions or paragraphs on the same line.`

    const res = await fetch('/api/ai/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: [{ role: 'user', content: systemContext + '\n\nStudent: ' + userMsg }],
        courseId: selectedCourse,
      }),
    })

    if (!res.ok || !res.body) {
      setAssignmentMessages([...newMessages, { role: 'assistant', content: 'AI service error. Please try again.' }])
      setLoading(false)
      return
    }
    const reader = res.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''
    let fullText = ''
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop() || ''
      for (const line of lines) {
        if (line.startsWith('data: ')) {
          try {
            const json = JSON.parse(line.slice(6))
            if (json.type === 'text' && json.content) { fullText += json.content; setStreamText(fixMarkdown(fullText)) }
            if (json.type === 'done') break
          } catch {}
        }
      }
    }
    setAssignmentMessages([...newMessages, { role: 'assistant', content: fixMarkdown(fullText) || 'No response. Please try again.' }])
    setStreamText('')
    setLoading(false)
  }

  function downloadQuiz() {
    if (!quizQuestions.length) return
    const course = courses.find(c => c.id === selectedCourse)
    const date = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })

    const questionsHtml = quizQuestions.map((q, i) => {
      const opts = (q.options || []).map((o, j) => `
        <div style="display:flex;align-items:flex-start;gap:10px;margin-bottom:8px;">
          <div style="width:22px;height:22px;border-radius:50%;border:1.5px solid #6366f1;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;color:#6366f1;flex-shrink:0;">${String.fromCharCode(65+j)}</div>
          <span style="font-size:13px;color:#374151;line-height:1.5;">${o}</span>
        </div>`).join('')
      return `
        <div style="margin-bottom:28px;padding:18px;border:1px solid #e5e7eb;border-radius:12px;background:#fff;">
          <div style="font-size:13px;font-weight:700;color:#6b7280;margin-bottom:8px;">Question ${i+1}${q.topic ? ` · ${q.topic}` : ''}</div>
          <div style="font-size:15px;font-weight:600;color:#111827;margin-bottom:14px;line-height:1.55;">${q.question}</div>
          ${opts}
        </div>`
    }).join('')

    const answerKey = quizQuestions.map((q, i) =>
      `<span style="display:inline-block;margin:4px 6px;font-size:12px;color:#374151;"><strong>${i+1}.</strong> ${q.correct_answer}</span>`
    ).join('')

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<title>Syllo Quiz</title>
<style>
  * { margin:0;padding:0;box-sizing:border-box; }
  body { font-family:'Segoe UI',Arial,sans-serif;background:#fff;padding:32px;max-width:800px;margin:0 auto;color:#111; }
  .header { display:flex;align-items:center;justify-content:space-between;padding-bottom:16px;border-bottom:2px solid #6366f1;margin-bottom:28px; }
  .logo-wrap { display:flex;align-items:center;gap:10px; }
  .logo-wrap img { width:40px;height:40px;border-radius:9px;object-fit:cover; }
  .brand-name { font-size:20px;font-weight:800;color:#6366f1;letter-spacing:-0.5px; }
  .brand-sub { font-size:9px;font-weight:600;color:#a1a1aa;letter-spacing:2px;text-transform:uppercase; }
  .meta { text-align:right;font-size:12px;color:#71717a; }
  .meta strong { display:block;font-size:13px;color:#111; }
  .name-row { display:flex;gap:40px;margin-bottom:28px;padding:12px 16px;border:1px solid #e5e7eb;border-radius:8px;background:#f9fafb; }
  .name-row div { flex:1; }
  .name-row label { font-size:11px;font-weight:600;color:#6b7280;text-transform:uppercase;letter-spacing:1px;display:block;margin-bottom:4px; }
  .name-row .line { height:1px;background:#d1d5db;margin-top:18px; }
  .answer-key { margin-top:32px;padding:16px;border:1px dashed #6366f1;border-radius:10px;background:#f5f3ff; }
  .answer-key h3 { font-size:12px;font-weight:700;color:#6366f1;text-transform:uppercase;letter-spacing:1.5px;margin-bottom:10px; }
  .footer { margin-top:32px;padding-top:12px;border-top:1px solid #e5e7eb;text-align:center;font-size:10px;color:#a1a1aa; }
  @media print { body{padding:20px;} }
</style>
</head>
<body>
<div class="header">
  <div class="logo-wrap">
    <img src="https://syllolb.vercel.app/syllo-logo.png" alt="Syllo"/>
    <div>
      <div class="brand-name">Syllo</div>
      <div class="brand-sub">Academic OS</div>
    </div>
  </div>
  <div class="meta">
    <strong>${course?.name || 'Practice Quiz'}</strong>
    ${date} · ${quizQuestions.length} Questions
  </div>
</div>

<div class="name-row">
  <div><label>Student Name</label><div class="line"></div></div>
  <div><label>Score</label><div class="line"></div></div>
  <div><label>Date</label><div class="line"></div></div>
</div>

${questionsHtml}

<div class="answer-key">
  <h3>Answer Key</h3>
  <div>${answerKey}</div>
</div>

<div class="footer">Generated by Syllo Academic OS &nbsp;·&nbsp; syllolb.vercel.app</div>
<script>window.onload = () => window.print()</script>
</body>
</html>`

    // iOS Safari blocks window.open with blob URLs in async context — write HTML directly instead
    const win = window.open('', '_blank')
    if (win) {
      win.document.open()
      win.document.write(html)
      win.document.close()
    } else {
      // Popup blocked — fallback to download
      const blob = new Blob([html], { type: 'text/html' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `syllo-quiz-${Date.now()}.html`
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 10000)
    }
  }


  function downloadRevision() {
    const date = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
    // Convert markdown to simple HTML
    const htmlContent = revisionText
      .replace(/^### (.+)$/gm, '<h3>$1</h3>')
      .replace(/^## (.+)$/gm, '<h2>$1</h2>')
      .replace(/^# (.+)$/gm, '<h1>$1</h1>')
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>')
      .replace(/^- (.+)$/gm, '<li>$1</li>')
      .replace(/(<li>.*<\/li>\n?)+/g, '<ul>$&</ul>')
      .replace(/\n\n/g, '</p><p>')
      .replace(/^(?!<[hul])/gm, '')

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>Syllo – Revision Sheet</title>
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { font-family: 'Segoe UI', Arial, sans-serif; color: #1a1a2e; background: #fff; padding: 40px; max-width: 800px; margin: 0 auto; }
  .header { display: flex; align-items: center; justify-content: space-between; padding-bottom: 20px; border-bottom: 2px solid #6366f1; margin-bottom: 28px; }
  .logo-wrap { display: flex; align-items: center; gap: 12px; }
  .logo-wrap img { width: 44px; height: 44px; border-radius: 10px; object-fit: contain; }
  .brand { display: flex; flex-direction: column; }
  .brand-name { font-size: 22px; font-weight: 800; color: #6366f1; letter-spacing: -0.5px; }
  .brand-sub { font-size: 10px; font-weight: 600; color: #a1a1aa; letter-spacing: 2px; text-transform: uppercase; }
  .meta { text-align: right; font-size: 12px; color: #71717a; }
  .meta strong { display: block; font-size: 13px; color: #3f3f46; }
  h1 { font-size: 22px; font-weight: 700; color: #1a1a2e; margin: 20px 0 10px; }
  h2 { font-size: 18px; font-weight: 700; color: #3730a3; margin: 18px 0 8px; border-left: 3px solid #6366f1; padding-left: 10px; }
  h3 { font-size: 15px; font-weight: 600; color: #4f46e5; margin: 14px 0 6px; }
  p { font-size: 14px; line-height: 1.7; color: #374151; margin-bottom: 10px; }
  ul { padding-left: 20px; margin-bottom: 10px; }
  li { font-size: 14px; line-height: 1.7; color: #374151; margin-bottom: 4px; }
  strong { color: #1f2937; }
  .footer { margin-top: 40px; padding-top: 16px; border-top: 1px solid #e5e7eb; text-align: center; font-size: 11px; color: #a1a1aa; }
  @media print { body { padding: 20px; } }
</style>
</head>
<body>
<div class="header">
  <div class="logo-wrap">
    <img src="https://syllolb.vercel.app/syllo-logo.png" alt="Syllo" />
    <div class="brand">
      <span class="brand-name">Syllo</span>
      <span class="brand-sub">Academic OS</span>
    </div>
  </div>
  <div class="meta">
    <strong>Revision Sheet</strong>
    ${date}
  </div>
</div>
<div class="content">
  <p>${htmlContent}</p>
</div>
<div class="footer">Generated by Syllo Academic OS &nbsp;·&nbsp; syllolb.vercel.app</div>
<script>window.onload = () => window.print()</script>
</body>
</html>`

    // iOS Safari blocks window.open with blob URLs in async context — write HTML directly instead
    const win = window.open('', '_blank')
    if (win) {
      win.document.open()
      win.document.write(html)
      win.document.close()
    } else {
      // Popup blocked — fallback to download
      const blob = new Blob([html], { type: 'text/html' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `syllo-revision-${Date.now()}.html`
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 10000)
    }
  }

  const tools = [
    { id: 'revision' as Tool, icon: BookOpen, label: 'Revision Sheet', desc: 'AI-generated study guide for your exam', color: 'indigo' },
    { id: 'quiz' as Tool, icon: Brain, label: 'Practice Quiz', desc: 'Test yourself with AI questions', color: 'violet' },
    { id: 'assignment' as Tool, icon: PenLine, label: 'Assignment Helper', desc: 'Get AI guidance on your assignments', color: 'emerald' },
  ]

  const currentQ = quizQuestions[quizIndex]

  return (
    <div className="p-4 sm:p-6 max-w-4xl mx-auto">
      <div className="mb-8">
        <div className="flex items-center gap-2 mb-1">
          <Sparkles size={16} className="text-indigo-400" />
          <span className="text-xs font-semibold text-indigo-400 uppercase tracking-wider">AI Study Tools</span>
        </div>
        <h1 className="text-2xl font-bold text-zinc-100">Study Tools</h1>
        <p className="text-zinc-500 text-sm mt-1">Revision sheets, practice quizzes, and assignment guidance — all powered by AI.</p>
      </div>

      {/* Tool selector */}
      <div className="grid grid-cols-3 gap-2 mb-6">
        {tools.map(t => (
          <button
            key={t.id}
            onClick={() => setActiveTool(t.id)}
            className={`p-3 sm:p-5 rounded-2xl border text-left transition-all active:scale-[0.97] ${
              activeTool === t.id
                ? 'bg-indigo-500/10 border-indigo-500/40 shadow-lg shadow-indigo-500/5'
                : 'bg-zinc-900 border-zinc-800 hover:border-zinc-700'
            }`}
          >
            <div className={`w-8 h-8 rounded-xl flex items-center justify-center mb-2 sm:mb-3 ${activeTool === t.id ? 'bg-indigo-500/20' : 'bg-zinc-800'}`}>
              <t.icon size={16} className={activeTool === t.id ? 'text-indigo-400' : 'text-zinc-500'} />
            </div>
            <div className={`text-[11px] sm:text-sm font-semibold leading-tight ${activeTool === t.id ? 'text-zinc-100' : 'text-zinc-300'}`}>{t.label}</div>
            <div className="text-xs text-zinc-500 leading-relaxed hidden sm:block mt-1">{t.desc}</div>
          </button>
        ))}
      </div>

      {/* Course selector (shared) */}
      {courses.length > 0 && (
        <div className="flex gap-2 flex-wrap mb-6">
          {courses.map(c => (
            <button
              key={c.id}
              onClick={() => setSelectedCourse(c.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold border transition-all ${
                selectedCourse === c.id
                  ? 'bg-zinc-800 border-zinc-600 text-zinc-100'
                  : 'bg-zinc-900 border-zinc-800 text-zinc-500 hover:border-zinc-700 hover:text-zinc-300'
              }`}
            >
              {c.icon && <span>{c.icon}</span>}
              {c.name}
            </button>
          ))}
        </div>
      )}

      {/* ─── REVISION SHEET ─── */}
      {activeTool === 'revision' && (
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
          <div className="px-6 py-5 border-b border-zinc-800/60">
            <h2 className="font-bold text-zinc-100 mb-4">Generate Revision Sheet</h2>
            <div className="flex flex-col sm:flex-row gap-3">
              {exams.length > 0 && (
                <select
                  value={selectedExam}
                  onChange={e => setSelectedExam(e.target.value)}
                  className="flex-1 bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-2.5 text-sm text-zinc-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="">No specific exam</option>
                  {exams.map(ex => (
                    <option key={ex.id} value={ex.id}>{ex.title} — {new Date(ex.exam_date).toLocaleDateString()}</option>
                  ))}
                </select>
              )}
              <input
                value={topic}
                onChange={e => setTopic(e.target.value)}
                placeholder="Focus topic (optional, e.g. Contract Law)"
                className="flex-1 bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-2.5 text-base lg:text-sm text-zinc-200 placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button
                onClick={generateRevision}
                disabled={loading || !selectedCourse}
                className="flex items-center gap-2 bg-indigo-500 hover:bg-indigo-400 disabled:opacity-50 text-white px-6 py-2.5 rounded-xl font-semibold text-sm transition-colors shrink-0"
              >
                {loading ? <Loader2 size={15} className="animate-spin" /> : <Sparkles size={15} />}
                Generate
              </button>
            </div>
          </div>

          {!revisionText && !loading && (
            <div className="text-center py-16 text-zinc-500">
              <BookOpen size={36} className="mx-auto mb-3 text-zinc-700" />
              <p className="text-sm">Select a course and click Generate to create your revision sheet.</p>
              <p className="text-xs text-zinc-600 mt-1">AI will use your uploaded course materials if available.</p>
            </div>
          )}

          {(revisionText || loading) && (
            <div className="p-6">
              {loading && !revisionText && (
                <div className="flex items-center gap-3 text-zinc-400 text-sm py-4">
                  <Loader2 size={16} className="animate-spin text-indigo-400" />
                  Generating your revision sheet...
                </div>
              )}
              <div className="prose prose-invert prose-sm max-w-none">
                <div className="text-zinc-300 text-sm leading-relaxed whitespace-pre-wrap font-mono">
                  {revisionText}
                  {loading && <span className="inline-block w-2 h-4 bg-indigo-400 ml-1 animate-pulse" />}
                </div>
              </div>
              {revisionDone && (
                <div className="flex gap-3 mt-6 pt-6 border-t border-zinc-800">
                  <button onClick={downloadRevision} className="flex items-center gap-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 px-4 py-2 rounded-lg text-sm font-medium transition-colors">
                    <Download size={14} /> Download
                  </button>
                  <button onClick={() => { setRevisionText(''); setRevisionDone(false) }} className="flex items-center gap-2 border border-zinc-700 text-zinc-400 hover:text-zinc-200 px-4 py-2 rounded-lg text-sm transition-colors">
                    <RotateCcw size={14} /> Regenerate
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ─── PRACTICE QUIZ ─── */}
      {activeTool === 'quiz' && (
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
          {quizQuestions.length === 0 && !loading && (
            <>
              <div className="px-6 py-5 border-b border-zinc-800/60">
                <h2 className="font-bold text-zinc-100 mb-4">Practice Quiz</h2>
                <div className="flex flex-col sm:flex-row gap-3">
                  <input
                    value={topic}
                    onChange={e => setTopic(e.target.value)}
                    placeholder="Topic to quiz on (optional)"
                    className="flex-1 bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-2.5 text-base lg:text-sm text-zinc-200 placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <select
                    value={quizCount}
                    onChange={e => setQuizCount(Number(e.target.value))}
                    className="bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-2.5 text-sm text-zinc-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value={5}>5 questions</option>
                    <option value={10}>10 questions</option>
                    <option value={15}>15 questions</option>
                  </select>
                  <button
                    onClick={generateQuiz}
                    disabled={loading || !selectedCourse}
                    className="flex items-center gap-2 bg-violet-500 hover:bg-violet-400 disabled:opacity-50 text-white px-6 py-2.5 rounded-xl font-semibold text-sm transition-colors shrink-0"
                  >
                    {loading ? <Loader2 size={15} className="animate-spin" /> : <Brain size={15} />}
                    Start Quiz
                  </button>
                </div>
              </div>
              {quizError ? (
                <div className="text-center py-12">
                  <div className="w-12 h-12 bg-red-500/10 border border-red-500/20 rounded-2xl flex items-center justify-center mx-auto mb-3">
                    <XCircle size={20} className="text-red-400" />
                  </div>
                  <p className="text-sm text-red-400 mb-4">{quizError}</p>
                  <button onClick={() => setQuizError('')} className="text-xs text-zinc-500 hover:text-zinc-300 underline">Try again</button>
                </div>
              ) : (
                <div className="text-center py-16 text-zinc-500">
                  <Brain size={36} className="mx-auto mb-3 text-zinc-700" />
                  <p className="text-sm">AI will generate multiple choice questions from your course.</p>
                  <p className="text-xs text-zinc-600 mt-1">Works even without uploaded materials — AI uses course knowledge.</p>
                </div>
              )}
            </>
          )}

          {loading && quizQuestions.length === 0 && (
            <div className="p-12 text-center">
              <Loader2 size={28} className="animate-spin text-violet-400 mx-auto mb-3" />
              <p className="text-zinc-400 text-sm">Generating quiz questions...</p>
            </div>
          )}

          {quizQuestions.length > 0 && !quizDone && currentQ && (
            <div className="p-6">
              {/* Progress + download */}
              <div className="flex items-center justify-between mb-6">
                <div className="flex gap-1">
                  {quizQuestions.map((_, i) => (
                    <div key={i} className={`h-1.5 rounded-full transition-colors ${
                      i < quizIndex ? 'bg-violet-500 w-6' : i === quizIndex ? 'bg-violet-400 w-6' : 'bg-zinc-700 w-4'
                    }`} />
                  ))}
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-zinc-500">{quizIndex + 1} / {quizQuestions.length}</span>
                  <button onClick={downloadQuiz} className="flex items-center gap-1.5 text-xs text-zinc-400 hover:text-violet-400 transition-colors">
                    <Download size={12} /> Print
                  </button>
                </div>
              </div>

              {currentQ.topic && (
                <div className="text-xs font-semibold text-violet-400 uppercase tracking-wider mb-3">{currentQ.topic}</div>
              )}
              <div className="text-base font-semibold text-zinc-100 mb-6 leading-relaxed">{currentQ.question}</div>

              <div className="space-y-2.5">
                {(currentQ.options || []).map((opt, i) => {
                  const isSelected = quizAnswer === opt
                  const isCorrect = opt === currentQ.correct_answer
                  let cls = 'border border-zinc-700 bg-zinc-800/50 text-zinc-300 hover:border-zinc-600 hover:bg-zinc-800'
                  if (quizAnswered) {
                    if (isCorrect) cls = 'border border-emerald-500/60 bg-emerald-500/10 text-emerald-300'
                    else if (isSelected) cls = 'border border-red-500/60 bg-red-500/10 text-red-300'
                    else cls = 'border border-zinc-800 bg-zinc-900/50 text-zinc-600'
                  }
                  return (
                    <button
                      key={i}
                      onClick={() => answerQuiz(opt)}
                      disabled={quizAnswered}
                      className={`w-full text-left px-4 py-3.5 rounded-xl text-sm font-medium transition-all flex items-center gap-3 ${cls}`}
                    >
                      <span className="shrink-0 w-6 h-6 rounded-full border border-current flex items-center justify-center text-xs font-bold">
                        {String.fromCharCode(65 + i)}
                      </span>
                      {opt}
                      {quizAnswered && isCorrect && <CheckCircle2 size={16} className="ml-auto text-emerald-400 shrink-0" />}
                      {quizAnswered && isSelected && !isCorrect && <XCircle size={16} className="ml-auto text-red-400 shrink-0" />}
                    </button>
                  )
                })}
              </div>

              {quizAnswered && (
                <div className="mt-5">
                  {currentQ.explanation && (
                    <div className="bg-zinc-800/60 border border-zinc-700/50 rounded-xl p-4 mb-4 text-sm text-zinc-300 leading-relaxed">
                      <span className="font-semibold text-zinc-200">Explanation: </span>{currentQ.explanation}
                    </div>
                  )}
                  <button
                    onClick={nextQuestion}
                    className="w-full flex items-center justify-center gap-2 bg-violet-500 hover:bg-violet-400 text-white py-3 rounded-xl font-semibold text-sm transition-colors"
                  >
                    {quizIndex + 1 < quizQuestions.length ? 'Next Question' : 'See Results'}
                    <ChevronRight size={16} />
                  </button>
                </div>
              )}
            </div>
          )}

          {quizDone && (
            <div className="p-8 text-center">
              <div className="text-5xl mb-4">
                {quizScore >= quizQuestions.length * 0.8 ? '🎉' : quizScore >= quizQuestions.length * 0.6 ? '👍' : '📚'}
              </div>
              <h3 className="text-2xl font-black text-zinc-100 mb-2">
                {quizScore} / {quizQuestions.length}
              </h3>
              <p className="text-zinc-400 mb-2">
                {quizScore >= quizQuestions.length * 0.8 ? 'Excellent! You know this material well.' :
                  quizScore >= quizQuestions.length * 0.6 ? 'Good effort. A bit more review and you\'ll nail it.' :
                  'Keep studying — generate a revision sheet to review the key concepts.'}
              </p>
              <div className="text-sm text-zinc-500 mb-8">
                {Math.round((quizScore / quizQuestions.length) * 100)}% correct
              </div>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <button onClick={resetQuiz} className="flex items-center justify-center gap-2 bg-violet-500 hover:bg-violet-400 text-white px-6 py-2.5 rounded-xl font-semibold text-sm transition-colors">
                  <RotateCcw size={14} /> Try Again
                </button>
                <button onClick={downloadQuiz} className="flex items-center justify-center gap-2 bg-indigo-500 hover:bg-indigo-400 text-white px-6 py-2.5 rounded-xl font-semibold text-sm transition-colors">
                  <Download size={14} /> Download Quiz (PDF)
                </button>
                <button onClick={() => setActiveTool('revision')} className="flex items-center justify-center gap-2 border border-zinc-700 text-zinc-300 hover:border-zinc-600 px-6 py-2.5 rounded-xl text-sm transition-colors">
                  <BookOpen size={14} /> Revision Sheet
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ─── ASSIGNMENT HELPER ─── */}
      {activeTool === 'assignment' && (
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden flex flex-col" style={{ height: 'min(580px, calc(100svh - 260px))' }}>
          <div className="px-6 py-4 border-b border-zinc-800/60 shrink-0">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-zinc-100">Assignment Helper</h2>
              {assignments.length > 0 && (
                <select
                  value={selectedAssignment}
                  onChange={e => setSelectedAssignment(e.target.value)}
                  className="bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-1.5 text-base lg:text-xs text-zinc-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="">General help</option>
                  {assignments.map(a => (
                    <option key={a.id} value={a.id}>{a.title}</option>
                  ))}
                </select>
              )}
            </div>
            {selectedAssignment && assignments.find(a => a.id === selectedAssignment) && (
              <div className="mt-2 text-xs text-zinc-500">
                Due: {new Date(assignments.find(a => a.id === selectedAssignment)!.due_date).toLocaleDateString()}
              </div>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {assignmentMessages.length === 0 && !streamText && (
              <div className="text-center py-12">
                <PenLine size={32} className="text-zinc-700 mx-auto mb-3" />
                <p className="text-zinc-500 text-sm mb-2">Your AI assignment tutor is ready.</p>
                <div className="text-zinc-600 text-xs space-y-1">
                  <p>Try asking: &quot;Help me understand what this assignment is asking&quot;</p>
                  <p>Or: &quot;How should I structure my essay?&quot;</p>
                  <p>Or: &quot;What are the key arguments for this topic?&quot;</p>
                </div>
              </div>
            )}
            {assignmentMessages.map((msg, i) => (
              <div key={i} className={`flex gap-2 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 mt-1 ${
                  msg.role === 'user' ? 'bg-indigo-500 text-white' : 'bg-zinc-700 text-zinc-300 border border-zinc-600'
                }`}>
                  {msg.role === 'user' ? 'U' : 'AI'}
                </div>
                <div className={`min-w-0 ${msg.role === 'user' ? 'max-w-[78%]' : 'flex-1'} px-4 py-3 rounded-2xl text-sm leading-relaxed break-words ${
                  msg.role === 'user'
                    ? 'bg-indigo-500 text-white rounded-tr-sm'
                    : 'bg-zinc-800 text-zinc-200 rounded-tl-sm'
                }`}>
                  {msg.role === 'user' ? (
                    <p className="whitespace-pre-wrap">{msg.content}</p>
                  ) : (
                    <ReactMarkdown
                      remarkPlugins={[remarkGfm]}
                      components={{
                        p: ({ children }) => <p className="mb-2 last:mb-0 leading-relaxed">{children}</p>,
                        strong: ({ children }) => <strong className="font-semibold text-white">{children}</strong>,
                        h1: ({ children }) => <h1 className="text-base font-bold text-white mt-3 mb-1.5 first:mt-0">{children}</h1>,
                        h2: ({ children }) => <h2 className="text-sm font-bold text-white mt-3 mb-1.5 first:mt-0">{children}</h2>,
                        h3: ({ children }) => <h3 className="text-sm font-semibold text-zinc-100 mt-2 mb-1 first:mt-0">{children}</h3>,
                        ul: ({ children }) => <ul className="list-disc list-outside ml-4 mb-2 space-y-0.5">{children}</ul>,
                        ol: ({ children }) => <ol className="list-decimal list-outside ml-4 mb-2 space-y-0.5">{children}</ol>,
                        li: ({ children }) => <li className="text-zinc-200 leading-relaxed">{children}</li>,
                        code: ({ children }) => <code className="bg-zinc-900 px-1.5 py-0.5 rounded text-xs font-mono text-indigo-300">{children}</code>,
                      }}
                    >
                      {msg.content}
                    </ReactMarkdown>
                  )}
                </div>
              </div>
            ))}
            {streamText && (
              <div className="flex gap-2">
                <div className="w-7 h-7 rounded-full bg-zinc-700 border border-zinc-600 flex items-center justify-center text-xs font-bold text-zinc-300 flex-shrink-0 mt-1">AI</div>
                <div className="flex-1 min-w-0 px-4 py-3 rounded-2xl rounded-tl-sm bg-zinc-800 text-zinc-200 text-sm leading-relaxed break-words">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>{streamText}</ReactMarkdown>
                  <span className="inline-block w-1.5 h-4 bg-indigo-400 ml-1 animate-pulse" />
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          <form onSubmit={sendAssignmentMessage} className="p-4 border-t border-zinc-800/60 shrink-0">
            {/* Hidden file input */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,.txt,.md,.csv"
              className="hidden"
              onChange={handleFileAttach}
            />
            {/* Attachment chip */}
            {(attachmentName || attachmentLoading) && (
              <div className="flex items-center gap-2 mb-2 px-1">
                <div className="flex items-center gap-1.5 bg-emerald-500/10 border border-emerald-500/30 rounded-lg px-3 py-1.5 text-xs text-emerald-400 max-w-full">
                  {attachmentLoading ? (
                    <><Loader2 size={11} className="animate-spin shrink-0" /><span>Reading file…</span></>
                  ) : (
                    <>
                      {attachmentName.match(/\.(jpg|jpeg|png|gif|webp)$/i) ? <ImageIcon size={11} className="shrink-0" /> : <FileText size={11} className="shrink-0" />}
                      <span className="truncate max-w-[200px]">{attachmentName}</span>
                      <button type="button" onClick={() => { setAttachmentText(''); setAttachmentName('') }} className="ml-1 hover:text-red-400 shrink-0">
                        <XIcon size={11} />
                      </button>
                    </>
                  )}
                </div>
              </div>
            )}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-10 h-10 bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 rounded-xl flex items-center justify-center shrink-0 transition-colors"
                title="Attach file or photo"
              >
                <Paperclip size={15} className="text-zinc-400" />
              </button>
              <input
                value={assignmentInput}
                onChange={e => setAssignmentInput(e.target.value)}
                placeholder={attachmentText ? 'Ask about your uploaded assignment…' : 'Ask about your assignment...'}
                className="flex-1 min-w-0 bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-2.5 text-base lg:text-sm text-zinc-200 placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button
                type="submit"
                disabled={loading || (!assignmentInput.trim() && !attachmentText)}
                className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white px-5 py-2.5 rounded-xl font-semibold text-sm transition-colors"
              >
                {loading ? <Loader2 size={14} className="animate-spin" /> : <ChevronRight size={14} />}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
