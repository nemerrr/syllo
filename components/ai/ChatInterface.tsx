'use client'

import { useState, useRef, useEffect, useCallback, memo } from 'react'
import { Send, Loader2, AlertTriangle, Mic, X, ImageIcon, Paperclip, Square, Plus } from 'lucide-react'
import MessageBubble from './MessageBubble'
import PanicMode from './PanicMode'
import VoiceTutor from './VoiceTutor'
import { cn } from '@/lib/utils'
import { createClient } from '@/lib/supabase/client'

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

interface Conversation {
  id: string
  title: string
  course_id: string | null
  created_at: string
}

// Normalize AI response so ReactMarkdown renders headings/bold correctly
// Preserves LaTeX delimiters ($...$, $$...$$) from being broken
function fixMarkdown(text: string): string {
  // Protect LaTeX blocks from regex modifications
  const latexBlocks: string[] = []
  let protected_ = text
    // Protect display math ($$...$$) first
    .replace(/\$\$[\s\S]*?\$\$/g, (match) => {
      latexBlocks.push(match)
      return `%%LATEX_${latexBlocks.length - 1}%%`
    })
    // Protect inline math ($...$) — but not dollar amounts
    .replace(/\$(?!\s)([^\$\n]+?)(?<!\s)\$/g, (match) => {
      latexBlocks.push(match)
      return `%%LATEX_${latexBlocks.length - 1}%%`
    })

  // Now safe to fix markdown structure
  protected_ = protected_
    .replace(/([^\n])(#{1,6} )/g, '$1\n\n$2')
    .replace(/([^\n])(\*\*[A-Z0-9])/g, '$1\n\n$2')
    .replace(/\n{3,}/g, '\n\n')
    .trim()

  // Restore LaTeX blocks
  for (let i = 0; i < latexBlocks.length; i++) {
    protected_ = protected_.replace(`%%LATEX_${i}%%`, latexBlocks[i])
  }
  return protected_
}

// Memoized bubble — only re-renders when its own content changes
const MemoMessage = memo(MessageBubble)

export default function ChatInterface({ courses, initialCourseId, conversations: initialConversations }: {
  courses: Course[]
  initialCourseId?: string
  conversations?: Conversation[]
}) {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [selectedCourseId, setSelectedCourseId] = useState(initialCourseId || '')
  const [showVoice, setShowVoice] = useState(false)
  const [error, setError] = useState('')
  const [imageBase64, setImageBase64] = useState('')
  const [imageName, setImageName] = useState('')
  const [imageLoading, setImageLoading] = useState(false)
  const [conversationId, setConversationId] = useState<string | null>(null)
  const [conversations, setConversations] = useState<Conversation[]>(initialConversations || [])
  const [courseDocCount, setCourseDocCount] = useState<number | null>(null)
  const bottomRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const imageInputRef = useRef<HTMLInputElement>(null)
  const abortRef = useRef<AbortController | null>(null)
  const supabase = useRef(createClient()).current

  // Load the most recent conversation on mount
  useEffect(() => {
    if (conversations.length > 0 && !conversationId) {
      loadConversation(conversations[0].id)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Check document count when course changes
  useEffect(() => {
    if (!selectedCourseId) { setCourseDocCount(null); return }
    supabase
      .from('documents')
      .select('id', { count: 'exact', head: true })
      .eq('course_id', selectedCourseId)
      .then(({ count }) => setCourseDocCount(count ?? 0))
  }, [selectedCourseId, supabase])

  async function loadConversation(id: string) {
    const { data: msgs } = await supabase
      .from('ai_messages')
      .select('id, role, content')
      .eq('conversation_id', id)
      .order('created_at', { ascending: true })

    if (msgs && msgs.length > 0) {
      setMessages(msgs.map(m => ({ id: m.id, role: m.role as 'user' | 'assistant', content: m.content })))
      setConversationId(id)
      // Set course context from conversation
      const conv = conversations.find(c => c.id === id)
      if (conv?.course_id) setSelectedCourseId(conv.course_id)
    }
  }

  function startNewChat() {
    setMessages([])
    setConversationId(null)
    setError('')
    setInput('')
    clearImage()
  }

  async function saveMessage(convId: string, role: 'user' | 'assistant', content: string) {
    await supabase.from('ai_messages').insert({
      conversation_id: convId,
      user_id: (await supabase.auth.getUser()).data.user?.id,
      role,
      content,
    })
  }

  async function getOrCreateConversation(firstMessage: string): Promise<string> {
    if (conversationId) return conversationId

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('Not authenticated')

    const title = firstMessage.slice(0, 80) || 'New Chat'
    const { data, error: err } = await supabase.from('ai_conversations').insert({
      user_id: user.id,
      course_id: selectedCourseId || null,
      title,
    }).select('id').single()

    if (err || !data) throw new Error('Failed to create conversation')

    setConversationId(data.id)
    setConversations(prev => [{ id: data.id, title, course_id: selectedCourseId || null, created_at: new Date().toISOString() }, ...prev])
    return data.id
  }

  // Abort in-flight request on unmount
  useEffect(() => {
    return () => { abortRef.current?.abort() }
  }, [])

  // Auto-dismiss errors after 5 seconds
  useEffect(() => {
    if (!error) return
    const t = setTimeout(() => setError(''), 5000)
    return () => clearTimeout(t)
  }, [error])

  // Scroll on new messages and during streaming
  const lastMsgCount = useRef(0)
  const lastContent = useRef('')
  useEffect(() => {
    const latestMsg = messages[messages.length - 1]
    const contentChanged = latestMsg && latestMsg.content !== lastContent.current
    if (messages.length !== lastMsgCount.current || (loading && contentChanged)) {
      lastMsgCount.current = messages.length
      if (latestMsg) lastContent.current = latestMsg.content
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages, loading])

  const handleImageUpload = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    e.target.value = ''

    setImageLoading(true)
    setImageName(file.name)

    try {
      if (file.type.startsWith('image/')) {
        const base64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader()
          reader.onload = () => resolve((reader.result as string).split(',')[1])
          reader.onerror = () => reject(new Error('Failed to read file'))
          reader.readAsDataURL(file)
        })

        const res = await fetch('/api/ai/read-image', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ image: base64, mimeType: file.type }),
        })
        const data = await res.json().catch(() => ({}))
        if (!res.ok) {
          setImageBase64('')
          setImageName('')
          setError(data.error === 'daily_limit'
            ? `Daily credit limit reached.`
            : 'Could not read the image. Try a clearer photo.')
        } else if (data.text) {
          setImageBase64(data.text)
        } else {
          setImageBase64('')
          setImageName('')
          setError('Could not read the image. Try a clearer photo.')
        }
      } else {
        const base64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader()
          reader.onload = () => {
            const dataUrl = reader.result as string
            resolve(dataUrl.split(',')[1] || '')
          }
          reader.onerror = () => reject(new Error('Failed to read file'))
          reader.readAsDataURL(file)
        })

        const res = await fetch('/api/ai/extract-text', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ file: base64, fileName: file.name, mimeType: file.type }),
        })
        const data = await res.json().catch(() => ({}))
        if (!res.ok || !data.text) {
          setImageBase64('')
          setImageName('')
          setError(data.error || 'Could not read this file. Try a different format.')
        } else {
          setImageBase64(data.text)
        }
      }
    } catch {
      setImageBase64('')
      setImageName('')
      setError('Failed to process file.')
    }
    setImageLoading(false)
  }, [])

  function clearImage() {
    setImageBase64('')
    setImageName('')
  }

  const sendMessage = useCallback(async () => {
    const text = input.trim()
    if (!text && !imageBase64) return
    if (loading) return
    setError('')

    let userContent = text || (imageName ? `[Uploaded image: ${imageName}] Help me with this.` : '')
    const capturedImageText = imageBase64

    const userMsg: Message = { id: Date.now().toString(), role: 'user', content: userContent }
    const assistantId = (Date.now() + 1).toString()

    setMessages(prev => [...prev, userMsg, { id: assistantId, role: 'assistant', content: '' }])
    setInput('')
    clearImage()
    setLoading(true)

    if (textareaRef.current) {
      textareaRef.current.style.height = '48px'
    }

    if (capturedImageText) {
      userContent = `[The student uploaded an image. Extracted content:\n${capturedImageText.slice(0, 4000)}\n]\n\n${text || 'Help me understand this.'}`
    }

    const fullUserMsg = { ...userMsg, content: userContent }
    setMessages(prev => prev.map(m => m.id === userMsg.id ? fullUserMsg : m))

    // Save user message to DB
    let convId: string
    try {
      convId = await getOrCreateConversation(text)
      saveMessage(convId, 'user', userContent)
    } catch {
      // Non-critical — continue with chat even if save fails
      convId = conversationId || ''
    }

    const controller = new AbortController()
    abortRef.current = controller
    let accumulated = ''

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [...messages, fullUserMsg].map(m => ({ role: m.role, content: m.content })),
          courseId: selectedCourseId || null,
        }),
        signal: controller.signal,
      })

      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        if (body.error === 'daily_limit') {
          throw new Error(`You've reached your daily credit limit. ${body.plan === 'free' ? 'Upgrade to Plus for more.' : 'Resets at midnight.'}`)
        }
        throw new Error(body.error || 'AI service error')
      }

      const reader = res.body?.getReader()
      if (!reader) throw new Error('No response stream')

      const decoder = new TextDecoder()
      let buffer = ''
      let lastFlush = 0

      const flush = (force = false) => {
        const now = Date.now()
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

      flush(true)

      if (!accumulated) {
        setMessages(prev => prev.filter(m => m.id !== assistantId))
        setError('No response received. Please try again.')
      } else if (convId) {
        // Save assistant message to DB
        saveMessage(convId, 'assistant', fixMarkdown(accumulated))
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        if (accumulated) {
          setMessages(prev => prev.map(m => m.id === assistantId ? { ...m, content: fixMarkdown(accumulated) } : m))
          if (convId) saveMessage(convId, 'assistant', fixMarkdown(accumulated))
        } else {
          setMessages(prev => prev.filter(m => m.id !== assistantId))
        }
      } else {
        const msg = err instanceof Error ? err.message : 'Something went wrong. Please try again.'
        setMessages(prev => prev.filter(m => m.id !== assistantId))
        setError(msg)
      }
    } finally {
      abortRef.current = null
      setLoading(false)
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [input, loading, messages, selectedCourseId, imageBase64, imageName, conversationId])

  const stopGenerating = useCallback(() => {
    abortRef.current?.abort()
  }, [])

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

      {/* Course selector + New Chat */}
      <div className="border-b border-zinc-800 flex items-center min-w-0">
        <div className="relative flex-1 flex items-center gap-2 px-3 py-2.5 overflow-x-auto scrollbar-hide min-w-0">
          <div className="absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-zinc-950 to-transparent pointer-events-none z-10 lg:hidden" />
          <button
            onClick={startNewChat}
            className="shrink-0 flex items-center gap-1 px-2.5 py-2 rounded-full text-xs font-medium bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 hover:bg-indigo-500/20 transition-colors"
            title="New chat"
          >
            <Plus size={12} />
            <span className="hidden sm:inline">New</span>
          </button>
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
                  'px-3 py-2.5 rounded-full text-xs font-medium transition-colors shrink-0 whitespace-nowrap border',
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
          <button onClick={() => setError('')} className="shrink-0 hover:text-red-300 w-11 h-11 flex items-center justify-center -mr-1">
            <X size={14} />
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
                ? courseDocCount && courseDocCount > 0
                  ? `Asking about ${selectedCourse.name}. I'll search your uploaded materials.`
                  : `Asking about ${selectedCourse.name}. Upload documents in Knowledge Base to get answers from your materials.`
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

      {/* Stop generating */}
      {loading && (
        <div className="flex justify-center py-1.5 shrink-0">
          <button
            onClick={stopGenerating}
            className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-xs text-zinc-300 transition-colors active:scale-95"
          >
            <Square size={10} className="fill-current" />
            Stop generating
          </button>
        </div>
      )}

      {/* Input */}
      <div className="px-3 pt-2 pb-2 border-t border-zinc-800 bg-zinc-950">
        <input ref={imageInputRef} type="file" accept="image/*,.pdf,.txt,.md,.csv,.doc,.docx" className="hidden" onChange={handleImageUpload} />
        {(imageName || imageLoading) && (
          <div className="flex items-center gap-2 mb-2 px-1">
            <div className="flex items-center gap-1.5 bg-indigo-500/10 border border-indigo-500/30 rounded-xl px-3 py-1.5 text-xs text-indigo-400 max-w-full">
              {imageLoading ? (
                <><Loader2 size={11} className="animate-spin shrink-0" /><span>Reading file...</span></>
              ) : (
                <>
                  <ImageIcon size={11} className="shrink-0" />
                  <span className="truncate max-w-[180px]">{imageName}</span>
                  <button type="button" onClick={clearImage} className="ml-1 hover:text-red-400 shrink-0 w-7 h-7 flex items-center justify-center min-w-[44px] min-h-[44px]">
                    <X size={11} />
                  </button>
                </>
              )}
            </div>
          </div>
        )}
        <div className="flex gap-2 items-end min-w-0">
          <div className="relative flex-1 min-w-0">
            <textarea
              ref={textareaRef}
              value={input}
              onChange={e => {
                setInput(e.target.value)
                e.target.style.height = 'auto'
                e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px'
              }}
              onKeyDown={handleKeyDown}
              placeholder={imageBase64 ? 'Ask about this image...' : 'Ask anything...'}
              rows={1}
              className="w-full bg-zinc-800 border border-zinc-700 rounded-2xl pl-4 pr-20 py-3 text-base lg:text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none overflow-hidden min-h-[48px]"
              style={{ height: '48px' }}
            />
            <div className="absolute right-1.5 bottom-1.5 flex gap-1">
              <button
                onClick={() => imageInputRef.current?.click()}
                className="w-11 h-11 rounded-xl flex items-center justify-center transition-colors hover:bg-zinc-700 active:scale-90"
                title="Upload image"
                aria-label="Upload image"
              >
                <Paperclip size={16} className="text-zinc-400" />
              </button>
              <button
                onClick={() => setShowVoice(true)}
                className="w-11 h-11 rounded-xl flex items-center justify-center transition-colors hover:bg-zinc-700 active:scale-90"
                aria-label="Voice input"
              >
                <Mic size={16} className="text-zinc-400" />
              </button>
            </div>
          </div>
          <button
            onClick={sendMessage}
            disabled={(!input.trim() && !imageBase64) || loading}
            aria-label={loading ? 'Sending message' : 'Send message'}
            className="w-11 h-11 bg-indigo-500 hover:bg-indigo-400 disabled:opacity-40 rounded-2xl flex items-center justify-center shrink-0 transition-all active:scale-95"
          >
            {loading
              ? <Loader2 size={16} className="animate-spin text-white" />
              : <Send size={16} className="text-white" />
            }
          </button>
        </div>
      </div>
    </div>
  )
}
