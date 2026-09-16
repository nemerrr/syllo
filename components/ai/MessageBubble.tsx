import { cn } from '@/lib/utils'
import { BookOpen } from 'lucide-react'

interface Source {
  document_name?: string
  documentName?: string
  course_name?: string
  courseName?: string
  page_number?: number
  pageNumber?: number
  document_id?: string
  documentId?: string
}

interface MessageBubbleProps {
  role: 'user' | 'assistant'
  content: string
  sources?: Source[]
  streaming?: boolean
}

export default function MessageBubble({ role, content, sources, streaming }: MessageBubbleProps) {
  return (
    <div className={cn('flex gap-3', role === 'user' ? 'flex-row-reverse' : 'flex-row')}>
      {/* Avatar */}
      <div className={cn(
        'w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 mt-1',
        role === 'user'
          ? 'bg-indigo-500 text-white'
          : 'bg-zinc-800 text-zinc-300 border border-zinc-700'
      )}>
        {role === 'user' ? 'U' : 'AI'}
      </div>

      <div className={cn('max-w-[80%]', role === 'user' ? 'items-end' : 'items-start', 'flex flex-col gap-1')}>
        {/* Message */}
        <div className={cn(
          'rounded-2xl px-4 py-3 text-sm leading-relaxed',
          role === 'user'
            ? 'bg-indigo-500 text-white rounded-tr-sm'
            : 'bg-zinc-800 text-zinc-200 border border-zinc-700/50 rounded-tl-sm'
        )}>
          {streaming && !content ? (
            <div className="flex items-center gap-1 py-1">
              <div className="w-2 h-2 rounded-full bg-zinc-500 animate-bounce" style={{ animationDelay: '0ms' }} />
              <div className="w-2 h-2 rounded-full bg-zinc-500 animate-bounce" style={{ animationDelay: '150ms' }} />
              <div className="w-2 h-2 rounded-full bg-zinc-500 animate-bounce" style={{ animationDelay: '300ms' }} />
            </div>
          ) : (
            <p className={cn('whitespace-pre-wrap', streaming && role === 'assistant' && content && 'streaming-cursor')}>
              {content}
            </p>
          )}
        </div>

        {/* Sources */}
        {sources && sources.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mt-1">
            {sources.map((s, i) => (
              <div
                key={i}
                className="flex items-center gap-1.5 px-2.5 py-1 bg-zinc-800/70 border border-zinc-700/50 rounded-full text-xs text-zinc-400"
              >
                <BookOpen size={10} />
                <span className="truncate max-w-[140px]">{s.document_name || s.documentName}</span>
                {(s.page_number || s.pageNumber) && (
                  <span className="text-zinc-600">p.{s.page_number || s.pageNumber}</span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
