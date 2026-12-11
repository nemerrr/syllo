'use client'

import { useState, useRef, useEffect, useCallback, memo } from 'react'
import { Send, Loader2, AlertTriangle, Mic, X, ImageIcon, Paperclip, Square, Plus, Clock, Trash2, MessageSquare } from 'lucide-react'
import MessageBubble from './MessageBubble'
import PanicMode from './PanicMode'
import VoiceTutor from './VoiceTutor'
import { cn } from '@/lib/utils'
import { createClient } from '@/lib/supabase/client'

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  error?: boolean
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
// Converts \(...\) → $...$ and \[...\] → $$...$$ before any other processing
// Protects LaTeX, code blocks, and bold text from being broken
function fixMarkdown(text: string): string {
  // 1. Convert \(...\) → $...$ and \[...\] → $$...$$ FIRST (before anything can break them)
  text = text.replace(/\\\(([\s\S]*?)\\\)/g, (_, inner) => `$${inner}$`)
  text = text.replace(/\\\[([\s\S]*?)\\\]/g, (_, inner) => `\n$$${inner}$$\n`)

  // 2. Protect blocks that must not be modified: $$, ```, `, then $
  const blocks: string[] = []
  let safe = text
    .replace(/(\$\$[\s\S]*?\$\$|```[\s\S]*?```|`[^`]+?`)/g, (m) => {
      blocks.push(m)
      return `%%B${blocks.length - 1}%%`
    })
    .replace(/\$(?!\s)([^\$\n]+?)(?<!\s)\$/g, (m) => {
      blocks.push(m)
      return `%%B${blocks.length - 1}%%`
    })

  // 3. Fix structure — only newlines before headings, collapse excess newlines
  //    NOTE: removed the old bold line-break regex (**[A-Z0-9]) which broke
  //    inline bold like "The case of **Currie v Misa**" and Python "b**2"
  safe = safe
    .replace(/([^\n])(#{1,6} )/g, '$1\n\n$2')
    .replace(/\n{3,}/g, '\n\n')
    .trim()

  // 4. Restore protected blocks
  for (let i = 0; i < blocks.length; i++) {
    safe = safe.replace(`%%B${i}%%`, blocks[i])
  }
  return safe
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
  const [showHistory, setShowHistory] = useState(false)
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
    setShowHistory(false)
  }

  async function deleteConversation(id: string, e: React.MouseEvent) {
    e.stopPropagation()
    await supabase.from('ai_conversations').delete().eq('id', id)
    setConversations(prev => prev.filter(c => c.id !== id))
    if (conversationId === id) {
      startNewChat()
    }
  }

  function handleSelectConversation(id: string) {
    loadConversation(id)
    setShowHistory(false)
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
    const t = setTimeout(() => setError(''), 8000)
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

    const userContent = text || (imageName ? `[Uploaded image: ${imageName}] Help me with this.` : '')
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

    // Build the content sent to the AI — includes OCR wrapper if an image was uploaded.
    // This is intentionally kept separate from userContent (the displayed message)
    // so the wrapper text never appears in the chat transcript.
    let apiContent = userContent
    if (capturedImageText) {
      apiContent = `[The student uploaded an image. Extracted content:\n${capturedImageText.slice(0, 4000)}\n]\n\n${text || 'Help me understand this.'}`
    }

    const fullUserMsg = { ...userMsg, content: apiContent }

    // Save user message to DB (store the clean display text, not the OCR wrapper)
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
        setMessages(prev => prev.map(m => m.id === assistantId
          ? { ...m, content: 'Sorry, I couldn\'t generate a response. Please try again.', error: true }
          : m
        ))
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
        setMessages(prev => prev.map(m => m.id === assistantId
          ? { ...m, content: msg, error: true }
          : m
        ))
      }
    } finally {
      abortRef.current = null
      setLoading(false)
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [input, loading, messages, selectedCourseId, imageBase64, imageName, conversationId])

  const pendingActionRef = useRef<string | null>(null)

  const handleAction = useCallback((action: string) => {
    if (loading) return
    pendingActionRef.current = action
    setInput(action)
  }, [loading])

  // When input changes due to an action, trigger send
  useEffect(() => {
    if (pendingActionRef.current && input === pendingActionRef.current) {
      pendingActionRef.current = null
      sendMessage()
    }
  }, [input, sendMessage])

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
  ]

  // Group conversations by date for display
  function formatConvDate(dateStr: string) {
    const d = new Date(dateStr)
    const now = new Date()
    const diff = now.getTime() - d.getTime()
    const days = Math.floor(diff / (1000 * 60 * 60 * 24))
    if (days === 0) return 'Today'
    if (days === 1) return 'Yesterday'
    if (days < 7) return `${days} days ago`
    if (days < 30) return `${Math.floor(days / 7)}w ago`
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  }

  return (
    <div className="flex flex-col h-full relative">
      {showVoice && <VoiceTutor courses={courses} onClose={() => setShowVoice(false)} />}

      {/* History drawer overlay */}
      {showHistory && (
        <div className="absolute inset-0 z-40 flex" onKeyDown={e => { if (e.key === 'Escape') setShowHistory(false) }}>
          {/* Backdrop */}
          <div className="absolute inset-0 bg-black/50" onClick={() => setShowHistory(false)} />
          {/* Drawer */}
          <div className="relative z-50 w-72 max-w-[80vw] bg-zinc-900 border-r border-zinc-800 flex flex-col h-full" style={{ animation: 'slideInLeft 150ms ease-out' }}>
            <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-800">
              <div className="flex items-center gap-2">
                <Clock size={14} className="text-indigo-400" />
                <span className="text-sm font-semibold text-zinc-200">Chat History</span>
              </div>
              <button
                onClick={() => setShowHistory(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 transition-colors"
                aria-label="Close history"
              >
                <X size={14} />
              </button>
            </div>

            <div className="px-3 py-2">
              <button
                onClick={startNewChat}
                className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-medium hover:bg-indigo-500/20 transition-colors"
              >
                <Plus size={12} />
                New Chat
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-2 pb-3">
              {conversations.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center px-4">
                  <MessageSquare size={24} className="text-zinc-700 mb-2" />
                  <p className="text-xs text-zinc-600">No conversations yet.</p>
                  <p className="text-xs text-zinc-700 mt-1">Start chatting to see your history here.</p>
                </div>
              ) : (
                <div className="space-y-0.5">
                  {conversations.map(conv => {
                    const isActive = conversationId === conv.id
                    const courseName = conv.course_id
                      ? courses.find(c => c.id === conv.course_id)?.name
                      : null
                    return (
                      <button
                        key={conv.id}
                        onClick={() => handleSelectConversation(conv.id)}
                        className={cn(
                          'w-full text-left px-3 py-2.5 rounded-xl text-xs transition-colors group flex items-start gap-2',
                          isActive
                            ? 'bg-indigo-500/15 text-indigo-300 border border-indigo-500/20'
                            : 'text-zinc-400 hover:bg-zinc-800/80 hover:text-zinc-200 border border-transparent'
                        )}
                      >
                        <div className="flex-1 min-w-0">
                          <div className="truncate font-medium leading-snug">{conv.title}</div>
                          <div className="flex items-center gap-1.5 mt-1">
                            <span className="text-[10px] text-zinc-600">{formatConvDate(conv.created_at)}</span>
                            {courseName && (
                              <>
                                <span className="text-[10px] text-zinc-700">·</span>
                                <span className="text-[10px] text-zinc-600 truncate max-w-[100px]">{courseName}</span>
                              </>
                            )}
                          </div>
                        </div>
                        <button
                          onClick={(e) => deleteConversation(conv.id, e)}
                          className="shrink-0 w-6 h-6 rounded-md flex items-center justify-center opacity-0 group-hover:opacity-100 hover:bg-red-500/20 hover:text-red-400 text-zinc-600 transition-all"
                          title="Delete conversation"
                          aria-label="Delete conversation"
                        >
                          <Trash2 size={11} />
                        </button>
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Course selector bar */}
      <div className="border-b border-zinc-800 flex items-center gap-1.5 px-3 py-2.5 overflow-x-auto scrollbar-hide min-w-0">
        <button
          onClick={() => setShowHistory(true)}
          className={cn(
            'shrink-0 w-10 h-10 rounded-full flex items-center justify-center border transition-colors',
            conversations.length > 0
              ? 'bg-zinc-800/60 text-zinc-400 border-zinc-700/50 hover:bg-zinc-700/60 hover:text-zinc-200'
              : 'bg-zinc-800/30 text-zinc-600 border-zinc-800/50'
          )}
          title="Chat history"
          aria-label="Chat history"
        >
          <Clock size={14} />
        </button>
        <button
          onClick={startNewChat}
          className="shrink-0 w-10 h-10 rounded-full flex items-center justify-center bg-indigo-500/10 text-indigo-400 border border-indigo-500/20"
          title="New chat"
          aria-label="New chat"
        >
          <Plus size={14} />
        </button>
        <button
          onClick={() => setSelectedCourseId('')}
          className={cn(
            'px-3.5 py-2 rounded-full text-xs font-medium transition-colors shrink-0 whitespace-nowrap',
            !selectedCourseId
              ? 'bg-indigo-500/20 text-indigo-400 border border-indigo-500/30'
              : 'bg-zinc-800/60 text-zinc-400 border border-zinc-700/50'
          )}
        >
          All
        </button>
        {courses.map(course => (
          <button
            key={course.id}
            onClick={() => setSelectedCourseId(course.id)}
            className={cn(
              'px-3.5 py-2 rounded-full text-xs font-medium transition-colors shrink-0 whitespace-nowrap border',
              selectedCourseId === course.id ? 'text-white' : 'bg-zinc-800/60 text-zinc-400 border-zinc-700/50'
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
        <div className="shrink-0 lg:hidden ml-auto">
          <PanicMode compact />
        </div>
      </div>

      {/* Error banner */}
      {error && (
        <div className="mx-3 mt-2 flex items-center gap-2 bg-red-500/10 border border-red-500/20 rounded-xl px-3 py-2 text-xs text-red-400">
          <AlertTriangle size={12} className="shrink-0" />
          <span className="flex-1">{error}</span>
          <button onClick={() => setError('')} aria-label="Dismiss error" className="shrink-0 hover:text-red-300 w-11 h-11 flex items-center justify-center -mr-1">
            <X size={14} />
          </button>
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden px-3 py-4 space-y-3">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center flex-1 py-6">
            <div className="w-12 h-12 bg-indigo-500/10 rounded-2xl flex items-center justify-center mb-3">
              <span className="text-xl">🎓</span>
            </div>
            <h3 className="text-zinc-200 font-semibold mb-1 text-sm">Your AI Tutor</h3>
            <p className="text-zinc-500 text-xs max-w-xs mx-auto leading-relaxed text-center mb-4">
              {selectedCourse
                ? courseDocCount && courseDocCount > 0
                  ? `Asking about ${selectedCourse.name}.`
                  : `Asking about ${selectedCourse.name}.`
                : 'Ask me anything about your courses.'}
            </p>
            <div className="flex flex-col gap-2 w-full max-w-sm px-4">
              {suggestions.map(s => (
                <button
                  key={s}
                  onClick={() => handleAction(s)}
                  className="w-full text-left px-4 py-3 bg-zinc-800/40 hover:bg-zinc-800 border border-zinc-700/40 rounded-xl text-sm text-zinc-400 transition-colors"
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
            error={msg.error}
            streaming={loading && i === messages.length - 1 && msg.role === 'assistant'}
            onAction={msg.role === 'assistant' && i === messages.length - 1 ? handleAction : undefined}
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
        <input ref={imageInputRef} type="file" accept="image/*,.pdf,.txt,.md,.csv,.doc,.docx" className="hidden" onChange={handleImageUpload} aria-label="Upload file to AI Tutor" />
        {(imageName || imageLoading) && (
          <div className="flex items-center gap-2 mb-2 px-1">
            <div className="flex items-center gap-1.5 bg-indigo-500/10 border border-indigo-500/30 rounded-xl px-3 py-1.5 text-xs text-indigo-400 max-w-full">
              {imageLoading ? (
                <><Loader2 size={11} className="animate-spin shrink-0" /><span>Reading file...</span></>
              ) : (
                <>
                  <ImageIcon size={11} className="shrink-0" />
                  <span className="truncate max-w-[180px]">{imageName}</span>
                  <button type="button" onClick={clearImage} aria-label="Remove image" className="ml-1 hover:text-red-400 shrink-0 w-7 h-7 flex items-center justify-center min-w-[44px] min-h-[44px]">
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
              aria-label="Message the AI tutor"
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
