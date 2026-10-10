'use client'

import { useState, useRef, useEffect, useCallback, memo } from 'react'
import { Send, Loader2, AlertTriangle, Mic, X } from 'lucide-react'
import MessageBubble from './MessageBubble'
import PanicMode from './PanicMode'
import VoiceTutor from './VoiceTutor'
import { cn } from '@/lib/utils'

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
}

interface Course {
  id: string
  name: string
  color: string
}

// Normalize AI response so ReactMarkdown renders headings/bold correctly
function fixMarkdown(text: string): string {
  return text
    .replace(/([^\n])(#{1,6} )/g, '$1\n\n$2')
    .replace(/([^\n])(\*\*[A-Z0-9])/g, '$1\n\n$2')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

// Memoized bubble — only re-renders when its own content changes
const MemoMessage = memo(MessageBubble)

export default function ChatInterface({ courses, initialCourseId }: { courses: Course[]; initialCourseId?: string }) {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [selectedCourseId, setSelectedCourseId] = useState(initialCourseId || '')
  const [showVoice, setShowVoice] = useState(false)
  const [error, setError] = useState('')
  const bottomRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  // Scroll on new messages — not on every token
  const lastMsgCount = useRef(0)
  useEffect(() => {
    if (messages.length !== lastMsgCount.current) {
      lastMsgCount.current = messages.length
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages.length])

  const sendMessage = useCallback(async () => {
    const text = input.trim()
    if (!text || loading) return
    setError('')

    const userMsg: Message = { id: Date.now().toString(), role: 'user', content: text }
    const assistantId = (Date.now() + 1).toString()

    setMessages(prev => [...prev, userMsg, { id: assistantId, role: 'assistant', content: '' }])
    setInput('')
    setLoading(true)

    // Reset textarea height
    if (textareaRef.current) {
      textareaRef.current.style.height = '48px'
    }

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [...messages, userMsg].map(m => ({ role: m.role, content: m.content })),
          courseId: selectedCourseId || null,
        }),
      })

      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        if (body.error === 'daily_limit') {
          throw new Error(`You've used all ${body.limit} daily credits. ${body.plan === 'free' ? 'Upgrade to Plus for more.' : 'Resets at midnight.'}`)
        }
        throw new Error(body.error || 'AI service error')
      }

      const reader = res.body?.getReader()
      if (!reader) throw new Error('No response stream')

      const decoder = new TextDecoder()
      let buffer = ''
      let accumulated = ''
      let lastFlush = 0

      const flush = (force = false) => {
        const now = Date.now()
        // Flush at most every 30ms to avoid too many re-renders, always flush on force
        if (force || now - lastFlush >= 30) {
          lastFlush = now
          const snapshot = force ? fixMarkdown(accumulated) : accumulated
          setMessages(prev => prev.map(m => m.id === assistantId ? { ...m, content: snapshot } : m))
        }
      }

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() ?? ''

        let hasNew = false
        for (const line of lines) {
          if (!line.startsWith('data: ')) continue
          try {
            const data = JSON.parse(line.slice(6))
            if (data.type === 'text' && data.content) {
              accumulated += data.content
              hasNew = true
            }
          } catch { /* ignore */ }
        }

        if (hasNew) flush()
      }

      // Always do a final flush with complete content
      flush(true)

      if (!accumulated) {
        setMessages(prev => prev.filter(m => m.id !== assistantId))
        setError('No response received. Please try again.')
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Something went wrong. Please try again.'
      setMessages(prev => prev.filter(m => m.id !== assistantId))
      setError(msg)
    } finally {
      setLoading(false)
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [input, loading, messages, selectedCourseId])

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  const selectedCourse = courses.find(c => c.id === selectedCourseId)
  const suggestions = [
    'Explain the key concepts from my last lecture',
    'What are the most important topics for my exam?',
    'Quiz me on this material',
    'Summarize what I need to know',
  ]

  return (
    <div className="flex flex-col h-full">
      {showVoice && <VoiceTutor courses={courses} onClose={() => setShowVoice(false)} />}

      {/* Course selector */}
      <div className="border-b border-zinc-800 flex items-center min-w-0">
        <div className="flex-1 flex items-center gap-2 px-3 py-2.5 overflow-x-auto scrollbar-hide min-w-0">
          <span className="text-xs text-zinc-500 shrink-0">Context:</span>
          <div className="flex gap-1.5 flex-nowrap">
            <button
              onClick={() => setSelectedCourseId('')}
              className={cn(
                'px-3 py-2.5 rounded-full text-xs font-medium transition-colors shrink-0 whitespace-nowrap',
                !selectedCourseId
                  ? 'bg-indigo-500/20 text-indigo-400 border border-indigo-500/30'
                  : 'bg-zinc-800 text-zinc-400 border border-zinc-700'
              )}
            >
              All courses
            </button>
            {courses.map(course => (
              <button
                key={course.id}
                onClick={() => setSelectedCourseId(course.id)}
                className={cn(
                  'px-3 py-1.5 rounded-full text-xs font-medium transition-colors shrink-0 whitespace-nowrap border',
                  selectedCourseId === course.id ? 'text-white' : 'bg-zinc-800 text-zinc-400 border-zinc-700'
                )}
                style={selectedCourseId === course.id ? {
                  backgroundColor: course.color + '25',
                  borderColor: course.color + '50',
                  color: course.color,
                } : undefined}
              >
                {course.name}
              </button>
            ))}
          </div>
        </div>
        <div className="shrink-0 pr-3 lg:hidden">
          <PanicMode compact />
        </div>
      </div>

      {/* Error banner */}
      {error && (
        <div className="mx-3 mt-2 flex items-center gap-2 bg-red-500/10 border border-red-500/20 rounded-xl px-3 py-2 text-xs text-red-400">
          <AlertTriangle size={12} className="shrink-0" />
          <span className="flex-1">{error}</span>
          <button onClick={() => setError('')} className="shrink-0 hover:text-red-300">
            <X size={12} />
          </button>
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden px-3 py-4 space-y-3">
        {messages.length === 0 && (
          <div className="text-center py-10">
            <div className="w-14 h-14 bg-indigo-500/10 rounded-2xl flex items-center justify-center mx-auto mb-3">
              <span className="text-2xl">🎓</span>
            </div>
            <h3 className="text-zinc-200 font-semibold mb-1 text-sm">Your AI Tutor</h3>
            <p className="text-zinc-500 text-xs max-w-xs mx-auto leading-relaxed">
              {selectedCourse
                ? `Asking about ${selectedCourse.name}. I'll search your uploaded materials.`
                : 'Ask me anything about your courses.'}
            </p>
            <div className="mt-5 flex flex-col gap-2 px-4">
              {suggestions.map(s => (
                <button
                  key={s}
                  onClick={() => setInput(s)}
                  className="w-full text-left px-4 py-3 bg-zinc-800/60 hover:bg-zinc-800 border border-zinc-700/50 rounded-2xl text-xs text-zinc-300 transition-colors"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg, i) => (
          <MemoMessage
            key={msg.id}
            role={msg.role}
            content={msg.content}
            streaming={loading && i === messages.length - 1 && msg.role === 'assistant'}
          />
        ))}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] border-t border-zinc-800 bg-zinc-950">
        <div className="flex gap-2 items-end min-w-0">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={e => {
              setInput(e.target.value)
              e.target.style.height = 'auto'
              e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px'
            }}
            onKeyDown={handleKeyDown}
            placeholder="Ask about your course material..."
            rows={1}
            className="flex-1 min-w-0 bg-zinc-800 border border-zinc-700 rounded-2xl px-4 py-3 text-base lg:text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none overflow-hidden min-h-[48px]"
            style={{ height: '48px' }}
          />
          <button
            onClick={() => setShowVoice(true)}
            className="w-12 h-12 bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 rounded-2xl flex items-center justify-center shrink-0 transition-all active:scale-95"
          >
            <Mic size={18} className="text-zinc-300" />
          </button>
          <button
            onClick={sendMessage}
            disabled={!input.trim() || loading}
            className="w-12 h-12 bg-indigo-500 hover:bg-indigo-400 disabled:opacity-40 rounded-2xl flex items-center justify-center shrink-0 transition-all active:scale-95"
          >
            {loading
              ? <Loader2 size={18} className="animate-spin text-white" />
              : <Send size={18} className="text-white" />
            }
          </button>
        </div>
      </div>
    </div>
  )
}
