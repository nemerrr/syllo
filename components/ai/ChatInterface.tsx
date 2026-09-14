'use client'

import { useState, useRef, useEffect } from 'react'
import { Send, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import MessageBubble from './MessageBubble'
import { cn } from '@/lib/utils'

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  sources?: Array<{
    document_name: string
    course_name: string
    page_number: number
    document_id: string
  }>
}

interface Course {
  id: string
  name: string
  color: string
}

interface ChatInterfaceProps {
  courses: Course[]
  initialCourseId?: string
}

export default function ChatInterface({ courses, initialCourseId }: ChatInterfaceProps) {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [selectedCourseId, setSelectedCourseId] = useState(initialCourseId || '')
  const bottomRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  async function sendMessage() {
    const text = input.trim()
    if (!text || loading) return

    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: text,
    }
    setMessages(prev => [...prev, userMsg])
    setInput('')
    setLoading(true)

    // Add streaming assistant message
    const assistantId = (Date.now() + 1).toString()
    setMessages(prev => [...prev, { id: assistantId, role: 'assistant', content: '' }])

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [...messages, userMsg].map(m => ({ role: m.role, content: m.content })),
          courseId: selectedCourseId || null,
        }),
      })

      if (!res.ok) throw new Error('API error')

      const reader = res.body?.getReader()
      const decoder = new TextDecoder()
      let fullText = ''
      let sources: Message['sources'] = []

      if (reader) {
        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          const chunk = decoder.decode(value)
          const lines = chunk.split('\n')
          for (const line of lines) {
            if (line.startsWith('data: ')) {
              try {
                const data = JSON.parse(line.slice(6))
                if (data.type === 'text') {
                  fullText += data.content
                  setMessages(prev => prev.map(m =>
                    m.id === assistantId ? { ...m, content: fullText } : m
                  ))
                } else if (data.type === 'sources') {
                  sources = data.sources
                } else if (data.type === 'done') {
                  setMessages(prev => prev.map(m =>
                    m.id === assistantId ? { ...m, content: fullText, sources } : m
                  ))
                }
              } catch {}
            }
          }
        }
      }
    } catch {
      setMessages(prev => prev.map(m =>
        m.id === assistantId
          ? { ...m, content: 'Sorry, I encountered an error. Please check your API keys and try again.' }
          : m
      ))
    } finally {
      setLoading(false)
    }
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  const selectedCourse = courses.find(c => c.id === selectedCourseId)

  return (
    <div className="flex flex-col h-full">
      {/* Course selector */}
      <div className="px-4 py-3 border-b border-zinc-800 flex items-center gap-2">
        <span className="text-xs text-zinc-500">Context:</span>
        <div className="flex gap-2 flex-wrap">
          <button
            onClick={() => setSelectedCourseId('')}
            className={cn(
              'px-3 py-1 rounded-full text-xs font-medium transition-colors',
              !selectedCourseId
                ? 'bg-indigo-500/20 text-indigo-400 border border-indigo-500/30'
                : 'bg-zinc-800 text-zinc-500 hover:text-zinc-300 border border-zinc-700'
            )}
          >
            All courses
          </button>
          {courses.map(course => (
            <button
              key={course.id}
              onClick={() => setSelectedCourseId(course.id)}
              className={cn(
                'px-3 py-1 rounded-full text-xs font-medium transition-colors',
                selectedCourseId === course.id
                  ? 'text-white border'
                  : 'bg-zinc-800 text-zinc-500 hover:text-zinc-300 border border-zinc-700'
              )}
              style={selectedCourseId === course.id ? {
                backgroundColor: course.color + '20',
                borderColor: course.color + '40',
                color: course.color,
              } : undefined}
            >
              {course.name}
            </button>
          ))}
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 && (
          <div className="text-center py-16">
            <div className="w-14 h-14 bg-indigo-500/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <span className="text-2xl">🎓</span>
            </div>
            <h3 className="text-zinc-300 font-medium mb-1">Your AI Tutor</h3>
            <p className="text-zinc-500 text-sm max-w-sm mx-auto">
              Ask me anything about your courses. {selectedCourse
                ? `I'll search your ${selectedCourse.name} materials for relevant answers.`
                : 'Select a course above to focus on specific materials.'}
            </p>
            <div className="mt-4 flex flex-wrap gap-2 justify-center">
              {[
                'Explain the key concepts from my last lecture',
                'What are the most important topics for my next exam?',
                'Quiz me on this material',
              ].map(suggestion => (
                <button
                  key={suggestion}
                  onClick={() => setInput(suggestion)}
                  className="px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 rounded-full text-xs text-zinc-400 hover:text-zinc-300 transition-colors"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg, i) => (
          <MessageBubble
            key={msg.id}
            role={msg.role}
            content={msg.content}
            sources={msg.sources}
            streaming={loading && i === messages.length - 1 && msg.role === 'assistant'}
          />
        ))}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="p-4 border-t border-zinc-800">
        <div className="flex gap-3 items-end">
          <Textarea
            ref={textareaRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask about your course material..."
            className="flex-1 min-h-[44px] max-h-[160px] resize-none"
            rows={1}
          />
          <Button onClick={sendMessage} disabled={!input.trim() || loading} className="h-[44px] px-4">
            {loading ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
          </Button>
        </div>
        <p className="text-xs text-zinc-600 mt-2">Enter to send · Shift+Enter for new line</p>
      </div>
    </div>
  )
}
