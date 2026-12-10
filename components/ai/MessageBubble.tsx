'use client'

import { cn, preprocessLatex } from '@/lib/utils'
import { BookOpen, AlertTriangle } from 'lucide-react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'
import 'katex/dist/katex.min.css'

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
  error?: boolean
}

export default function MessageBubble({ role, content, sources, streaming, error }: MessageBubbleProps) {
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

      <div className={cn('min-w-0', role === 'user' ? 'max-w-[80%] items-end' : 'flex-1 items-start', 'flex flex-col gap-1')}>
        <div className={cn(
          'rounded-2xl px-4 py-3 text-sm leading-relaxed break-words',
          role === 'user'
            ? 'bg-indigo-500 text-white rounded-tr-sm'
            : 'bg-zinc-800 text-zinc-200 border border-zinc-700/50 rounded-tl-sm'
        )}>
          {error ? (
            <div className="flex items-center gap-2 text-red-400">
              <AlertTriangle size={14} className="shrink-0" />
              <span>{content}</span>
            </div>
          ) : streaming && !content ? (
            <div className="flex items-center gap-1 py-1">
              <div className="w-2 h-2 rounded-full bg-zinc-500 animate-bounce" style={{ animationDelay: '0ms' }} />
              <div className="w-2 h-2 rounded-full bg-zinc-500 animate-bounce" style={{ animationDelay: '150ms' }} />
              <div className="w-2 h-2 rounded-full bg-zinc-500 animate-bounce" style={{ animationDelay: '300ms' }} />
            </div>
          ) : role === 'user' ? (
            <p className="whitespace-pre-wrap">{content}</p>
          ) : (
            <div className="prose-ai">
              <ReactMarkdown
                remarkPlugins={[remarkGfm, remarkMath]}
                rehypePlugins={[rehypeKatex]}
                components={{
                  p: ({ children }) => <p className="mb-2 last:mb-0 leading-relaxed">{children}</p>,
                  strong: ({ children }) => <strong className="font-semibold text-white">{children}</strong>,
                  em: ({ children }) => <em className="italic text-zinc-300">{children}</em>,
                  h1: ({ children }) => <h2 className="text-base font-bold text-white mt-3 mb-1.5 first:mt-0">{children}</h2>,
                  h2: ({ children }) => <h3 className="text-sm font-bold text-white mt-3 mb-1.5 first:mt-0">{children}</h3>,
                  h3: ({ children }) => <h4 className="text-sm font-semibold text-zinc-100 mt-2 mb-1 first:mt-0">{children}</h4>,
                  ul: ({ children }) => <ul className="list-disc list-outside ml-4 mb-2 space-y-0.5">{children}</ul>,
                  ol: ({ children }) => <ol className="list-decimal list-outside ml-4 mb-2 space-y-0.5">{children}</ol>,
                  li: ({ children }) => <li className="text-zinc-200 leading-relaxed">{children}</li>,
                  code: ({ children, className }) => {
                    const isBlock = className?.includes('language-')
                    return isBlock ? (
                      <code className="block bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-xs font-mono text-zinc-300 my-2 overflow-x-auto whitespace-pre">{children}</code>
                    ) : (
                      <code className="bg-zinc-900 px-1.5 py-0.5 rounded text-xs font-mono text-indigo-300">{children}</code>
                    )
                  },
                  pre: ({ children }) => <pre className="my-2">{children}</pre>,
                  blockquote: ({ children }) => <blockquote className="border-l-2 border-indigo-500 pl-3 my-2 text-zinc-400 italic">{children}</blockquote>,
                  table: ({ children }) => (
                    <div className="overflow-x-auto my-2">
                      <table className="text-xs w-full border-collapse">{children}</table>
                    </div>
                  ),
                  th: ({ children }) => <th className="border border-zinc-600 px-2 py-1 bg-zinc-700 text-left font-semibold text-zinc-200">{children}</th>,
                  td: ({ children }) => <td className="border border-zinc-700 px-2 py-1 text-zinc-300">{children}</td>,
                  hr: () => <hr className="border-zinc-700 my-3" />,
                  a: ({ href, children }) => <a href={href} target="_blank" rel="noopener noreferrer" className="text-indigo-400 underline underline-offset-2 hover:text-indigo-300">{children}</a>,
                }}
              >
                {preprocessLatex(content)}
              </ReactMarkdown>
              {streaming && content && (
                <span className="inline-block w-1 h-3.5 bg-indigo-400 ml-0.5 animate-pulse rounded-sm" />
              )}
            </div>
          )}
        </div>

        {/* Sources */}
        {sources && sources.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mt-1">
            {sources.map((s, i) => (
              <div key={i} className="flex items-center gap-1.5 px-2.5 py-1 bg-zinc-800/70 border border-zinc-700/50 rounded-full text-xs text-zinc-400">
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
