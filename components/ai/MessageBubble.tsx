'use client'

import { useState } from 'react'
import { cn, preprocessLatex } from '@/lib/utils'
import { BookOpen, AlertTriangle, Copy, Check, RefreshCw, ThumbsUp, ThumbsDown } from 'lucide-react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter'
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism'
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
  onAction?: (action: string) => void
}

function CodeBlock({ children, className }: { children: string; className?: string }) {
  const [copied, setCopied] = useState(false)
  const language = className?.replace('language-', '') || 'text'

  function handleCopy() {
    navigator.clipboard.writeText(children.trim())
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="relative group my-2 rounded-lg overflow-hidden border border-zinc-700">
      <div className="flex items-center justify-between px-3 py-1.5 bg-zinc-800 border-b border-zinc-700">
        <span className="text-[10px] font-mono text-zinc-500 uppercase">{language}</span>
        <button
          onClick={handleCopy}
          className="flex items-center gap-1 text-[10px] text-zinc-500 hover:text-zinc-300 transition-colors"
          aria-label="Copy code"
        >
          {copied ? <><Check size={11} /> Copied</> : <><Copy size={11} /> Copy</>}
        </button>
      </div>
      <SyntaxHighlighter
        language={language}
        style={oneDark}
        customStyle={{ margin: 0, padding: '0.75rem', fontSize: '0.75rem', background: '#18181b' }}
        wrapLongLines
      >
        {children.trim()}
      </SyntaxHighlighter>
    </div>
  )
}

export default function MessageBubble({ role, content, sources, streaming, error, onAction }: MessageBubbleProps) {
  const [msgCopied, setMsgCopied] = useState(false)
  const [liked, setLiked] = useState<'up' | 'down' | null>(null)

  function handleCopyMessage() {
    navigator.clipboard.writeText(content)
    setMsgCopied(true)
    setTimeout(() => setMsgCopied(false), 2000)
  }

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
          'break-words',
          role === 'user'
            ? 'rounded-2xl px-4 py-3 text-[15px] leading-relaxed bg-indigo-500 text-white rounded-tr-sm'
            : 'text-[15px] text-zinc-200 py-1'
        )} style={role === 'assistant' ? { lineHeight: '1.6' } : undefined}>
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
                  h2: ({ children }) => <h3 className="text-[14px] font-bold text-white mt-3 mb-1.5 first:mt-0">{children}</h3>,
                  h3: ({ children }) => <h4 className="text-[14px] font-semibold text-zinc-100 mt-2 mb-1 first:mt-0">{children}</h4>,
                  ul: ({ children }) => <ul className="list-disc list-outside ml-4 mb-2 space-y-0.5">{children}</ul>,
                  ol: ({ children }) => <ol className="list-decimal list-outside ml-4 mb-2 space-y-0.5">{children}</ol>,
                  li: ({ children }) => <li className="text-zinc-200 leading-relaxed">{children}</li>,
                  code: ({ children, className }) => {
                    const isBlock = className?.includes('language-')
                    if (isBlock) {
                      return <CodeBlock className={className}>{String(children)}</CodeBlock>
                    }
                    return (
                      <code className="bg-zinc-900 px-1.5 py-0.5 rounded text-xs font-mono text-indigo-300">{children}</code>
                    )
                  },
                  pre: ({ children }) => <>{children}</>,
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

        {/* Action buttons for AI messages */}
        {role === 'assistant' && !streaming && !error && content && (
          <div className="flex flex-wrap items-center gap-1 mt-1.5">
            {/* Icon actions */}
            <button
              onClick={handleCopyMessage}
              aria-label="Copy message"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800 transition-colors"
            >
              {msgCopied ? <Check size={14} /> : <Copy size={14} />}
            </button>
            {onAction && (
              <button
                onClick={() => onAction('Regenerate')}
                aria-label="Regenerate response"
                className="w-8 h-8 rounded-lg flex items-center justify-center text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800 transition-colors"
              >
                <RefreshCw size={14} />
              </button>
            )}
            <button
              onClick={() => setLiked(l => l === 'up' ? null : 'up')}
              aria-label="Good response"
              className={cn(
                'w-8 h-8 rounded-lg flex items-center justify-center transition-colors',
                liked === 'up' ? 'text-emerald-400 bg-emerald-500/10' : 'text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800'
              )}
            >
              <ThumbsUp size={14} />
            </button>
            <button
              onClick={() => setLiked(l => l === 'down' ? null : 'down')}
              aria-label="Bad response"
              className={cn(
                'w-8 h-8 rounded-lg flex items-center justify-center transition-colors',
                liked === 'down' ? 'text-red-400 bg-red-500/10' : 'text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800'
              )}
            >
              <ThumbsDown size={14} />
            </button>
            {onAction && (
              <>
                <div className="w-px h-4 bg-zinc-700/50 mx-1" />
                {['Explain more', 'Make simpler', 'Give me practice'].map(action => (
                  <button
                    key={action}
                    onClick={() => onAction(action)}
                    className="px-2.5 py-1 text-xs rounded-full border border-zinc-700 text-zinc-400 hover:text-zinc-200 hover:border-zinc-500 transition-colors"
                  >
                    {action}
                  </button>
                ))}
              </>
            )}
          </div>
        )}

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
