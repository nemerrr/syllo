'use client'

import { useState, useEffect, useCallback } from 'react'
import { toast } from 'sonner'
import {
  Key, Plus, Trash2, Copy, Check, Eye,
  Zap, Code2, BookOpen, Brain, FileText, BarChart3,
  ChevronDown, ChevronUp, AlertTriangle, RefreshCw,
} from 'lucide-react'
import ConfirmDialog from '@/components/ui/confirm-dialog'
import { parseLocalDate } from '@/lib/utils'

interface ApiKey {
  id: string
  name: string
  key_prefix: string
  usage_count: number
  daily_usage: number
  last_used_at: string | null
  is_active: boolean
  created_at: string
}

const ENDPOINTS = [
  {
    method: 'POST',
    path: '/api/v1/chat',
    icon: Brain,
    label: 'AI Chat',
    color: '#6366f1',
    desc: 'Streaming tutoring conversation',
    body: `{
  "messages": [
    { "role": "user", "content": "Explain Newton's second law" }
  ],
  "subject": "Physics",
  "stream": true
}`,
  },
  {
    method: 'POST',
    path: '/api/v1/explain',
    icon: BookOpen,
    label: 'Explain',
    color: '#8b5cf6',
    desc: 'Explain any concept clearly',
    body: `{
  "topic": "Integral calculus",
  "level": "beginner"
}`,
  },
  {
    method: 'POST',
    path: '/api/v1/quiz',
    icon: Zap,
    label: 'Quiz',
    color: '#f59e0b',
    desc: 'Generate multiple-choice questions',
    body: `{
  "topic": "World War II",
  "count": 5,
  "difficulty": "medium"
}`,
  },
  {
    method: 'POST',
    path: '/api/v1/study-plan',
    icon: BarChart3,
    label: 'Study Plan',
    color: '#10b981',
    desc: 'Personalised exam study schedule',
    body: `{
  "subject": "Organic Chemistry",
  "examDate": "2026-10-20",
  "hoursPerDay": 3
}`,
  },
  {
    method: 'POST',
    path: '/api/v1/revision',
    icon: FileText,
    label: 'Revision Sheet',
    color: '#3b82f6',
    desc: 'Concise cheat sheet / revision notes',
    body: `{
  "topic": "Photosynthesis",
  "format": "markdown"
}`,
  },
  {
    method: 'POST',
    path: '/api/v1/analyze',
    icon: Eye,
    label: 'Analyze',
    color: '#ec4899',
    desc: 'Analyze PDFs, images, lecture notes (Gemini)',
    body: `{
  "content": "Paste extracted PDF text here...",
  "type": "summarize"
}`,
  },
]

export default function DeveloperPage() {
  const [keys, setKeys] = useState<ApiKey[]>([])
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)
  const [newKeyName, setNewKeyName] = useState('')
  const [showCreate, setShowCreate] = useState(false)
  const [newlyCreatedKey, setNewlyCreatedKey] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [openEndpoint, setOpenEndpoint] = useState<string | null>(null)
  const [copiedSnippet, setCopiedSnippet] = useState<string | null>(null)
  const [revoking, setRevoking] = useState<string | null>(null)
  const [confirmRevoke, setConfirmRevoke] = useState<{ id: string; name: string } | null>(null)

  const loadKeys = useCallback(async () => {
    try {
      const res = await fetch('/api/v1/keys')
      if (res.ok) {
        const data = await res.json()
        setKeys(data.keys ?? [])
      }
    } catch {
      toast.error('Failed to load API keys')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { loadKeys() }, [loadKeys])

  async function createKey() {
    if (!newKeyName.trim()) return toast.error('Enter a name for this key')
    setCreating(true)
    try {
      const res = await fetch('/api/v1/keys', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newKeyName.trim() }),
      })
      const data = await res.json()
      if (!res.ok) return toast.error(data.error || 'Failed to create key')
      setNewlyCreatedKey(data.key)
      setNewKeyName('')
      setShowCreate(false)
      await loadKeys()
      toast.success('API key created')
    } catch {
      toast.error('Failed to create key')
    } finally {
      setCreating(false)
    }
  }

  async function revokeKey(id: string) {
    setRevoking(id)
    try {
      const res = await fetch('/api/v1/keys', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      })
      if (!res.ok) {
        const data = await res.json()
        return toast.error(data.error || 'Failed to revoke key')
      }
      setKeys(prev => prev.filter(k => k.id !== id))
      toast.success('Key revoked')
    } catch {
      toast.error('Failed to revoke key')
    } finally {
      setRevoking(null)
      setConfirmRevoke(null)
    }
  }

  async function copyText(text: string, id: string) {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedSnippet(id)
      setTimeout(() => setCopiedSnippet(null), 2000)
    } catch { toast.error('Failed to copy') }
  }

  async function copyKey() {
    if (!newlyCreatedKey) return
    try {
      await navigator.clipboard.writeText(newlyCreatedKey)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch { toast.error('Failed to copy') }
  }

  const totalUsage = keys.reduce((s, k) => s + (k.usage_count || 0), 0)
  const todayUsage = keys.reduce((s, k) => s + (k.daily_usage || 0), 0)

  return (
    <div className="min-h-screen pb-28 lg:pb-10" style={{ background: 'var(--bg)' }}>
      <div className="max-w-2xl mx-auto px-4 pt-6 sm:px-6 space-y-5">

        {/* Header */}
        <div>
          <div className="flex items-center gap-2.5 mb-1">
            <div className="w-8 h-8 rounded-xl flex items-center justify-center"
              style={{ background: 'rgba(99,102,241,0.15)', border: '1px solid rgba(99,102,241,0.25)' }}>
              <Code2 size={15} className="text-indigo-400" />
            </div>
            <h1 className="text-xl font-black text-white tracking-tight">Developer API</h1>
          </div>
          <p className="text-sm" style={{ color: 'var(--fg-dim)' }}>
            Build apps on top of Syllo — AI tutoring, quizzes, study plans, and more.
          </p>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: 'API Keys', value: keys.length, max: 10 },
            { label: 'Total calls', value: totalUsage.toLocaleString(), max: null },
            { label: 'Today', value: todayUsage, max: 200 },
          ].map(s => (
            <div key={s.label} className="rounded-xl p-3 text-center"
              style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)' }}>
              <div className="text-lg font-black text-white">
                {s.value}{s.max ? <span className="text-xs font-normal" style={{ color: 'var(--fg-faint)' }}>/{s.max}</span> : ''}
              </div>
              <div className="text-[10px] mt-0.5" style={{ color: 'var(--fg-faint)' }}>{s.label}</div>
            </div>
          ))}
        </div>

        {/* New key banner — shown once after creation */}
        {newlyCreatedKey && (
          <div className="rounded-xl p-4 space-y-3"
            style={{ background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.25)' }}>
            <div className="flex items-center gap-2">
              <AlertTriangle size={14} className="text-emerald-400 shrink-0" />
              <span className="text-xs font-semibold text-emerald-400">
                Copy your key now — it will not be shown again.
              </span>
            </div>
            <div className="flex items-center gap-2 rounded-lg px-3 py-2.5"
              style={{ background: 'var(--bg-input)', border: '1px solid var(--border)' }}>
              <code className="flex-1 text-xs text-emerald-300 font-mono break-all">{newlyCreatedKey}</code>
              <button onClick={copyKey}
                className="shrink-0 p-1.5 rounded-lg transition-colors"
                style={{ background: 'var(--bg-surface)' }}>
                {copied ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} className="text-white/50" />}
              </button>
            </div>
            <button onClick={() => setNewlyCreatedKey(null)}
              className="text-[11px] text-emerald-600 hover:text-emerald-400 transition-colors">
              I&apos;ve saved it — dismiss
            </button>
          </div>
        )}

        {/* API Keys list */}
        <div className="rounded-2xl overflow-hidden"
          style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)' }}>

          <div className="flex items-center justify-between px-4 py-3.5"
            style={{ borderBottom: '1px solid var(--border-sub)' }}>
            <div className="flex items-center gap-2">
              <Key size={14} className="text-indigo-400" />
              <span className="text-sm font-semibold text-white">Your keys</span>
            </div>
            <button
              onClick={() => setShowCreate(!showCreate)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all active:scale-95"
              style={{ background: 'rgba(99,102,241,0.15)', border: '1px solid rgba(99,102,241,0.25)', color: '#818cf8' }}
            >
              <Plus size={12} />
              New key
            </button>
          </div>

          {/* Create form */}
          {showCreate && (
            <div className="px-4 py-4 flex gap-2"
              style={{ borderBottom: '1px solid var(--border-sub)', background: 'rgba(99,102,241,0.04)' }}>
              <input
                autoFocus
                value={newKeyName}
                onChange={e => setNewKeyName(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && createKey()}
                placeholder="Key name — e.g. My App"
                maxLength={100}
                className="flex-1 bg-transparent text-sm text-white placeholder-white/20 outline-none"
              />
              <button
                onClick={createKey}
                disabled={creating || !newKeyName.trim()}
                className="px-4 py-2 rounded-lg text-xs font-bold transition-all active:scale-95 disabled:opacity-40"
                style={{ background: '#6366f1', color: 'white' }}
              >
                {creating ? <RefreshCw size={12} className="animate-spin" /> : 'Create'}
              </button>
            </div>
          )}

          {/* Keys */}
          {loading ? (
            <div className="px-4 py-8 text-center">
              <RefreshCw size={16} className="animate-spin text-white/20 mx-auto" />
            </div>
          ) : keys.length === 0 ? (
            <div className="px-4 py-10 text-center">
              <Key size={24} className="mx-auto mb-3" style={{ color: 'var(--fg-faint)' }} />
              <p className="text-sm" style={{ color: 'var(--fg-faint)' }}>No API keys yet. Create one above.</p>
            </div>
          ) : (
            <div>
              {keys.map((k, i) => (
                <div key={k.id}
                  style={{ borderBottom: i < keys.length - 1 ? '1px solid var(--border-sub)' : 'none' }}
                  className="px-4 py-3.5 flex items-center gap-3">
                  {/* Status dot */}
                  <div className={`w-1.5 h-1.5 rounded-full shrink-0 ${k.is_active ? 'bg-emerald-400' : 'bg-zinc-600'}`} />

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-white/90 truncate">{k.name}</span>
                    </div>
                    <div className="flex items-center gap-3 mt-0.5 flex-wrap">
                      <code className="text-[11px] font-mono" style={{ color: 'var(--fg-faint)' }}>
                        {k.key_prefix}
                      </code>
                      <span className="text-[10px]" style={{ color: 'var(--fg-faint)' }}>
                        {k.daily_usage}/200 today · {k.usage_count.toLocaleString()} total
                      </span>
                    </div>
                    {k.last_used_at && (
                      <div className="text-[10px] mt-0.5" style={{ color: 'var(--fg-faint)' }}>
                        Last used {parseLocalDate(k.last_used_at).toLocaleDateString()}
                      </div>
                    )}
                  </div>

                  <button
                    onClick={() => setConfirmRevoke({ id: k.id, name: k.name })}
                    disabled={revoking === k.id}
                    className="p-2 rounded-lg transition-all active:scale-90 hover:bg-red-500/10 group"
                  >
                    {revoking === k.id
                      ? <RefreshCw size={13} className="animate-spin text-white/20" />
                      : <Trash2 size={13} className="text-white/40 group-hover:text-red-400 transition-colors" />
                    }
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Endpoints */}
        <div>
          <h2 className="text-xs font-semibold mb-3 tracking-wider uppercase"
            style={{ color: 'var(--fg-faint)' }}>
            API Reference
          </h2>

          <div className="space-y-2">
            {ENDPOINTS.map(ep => {
              const Icon = ep.icon
              const isOpen = openEndpoint === ep.path
              const curlSnippet = `curl -X ${ep.method} https://www.syllolb.com${ep.path} \\
  -H "Authorization: Bearer syllo_live_..." \\
  -H "Content-Type: application/json" \\
  -d '${ep.body}'`

              return (
                <div key={ep.path} className="rounded-xl overflow-hidden"
                  style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)' }}>

                  <button
                    onClick={() => setOpenEndpoint(isOpen ? null : ep.path)}
                    className="w-full flex items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-white/[0.02]"
                  >
                    <div className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                      style={{ background: `${ep.color}18`, border: `1px solid ${ep.color}30` }}>
                      <Icon size={13} style={{ color: ep.color }} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded"
                          style={{ background: 'rgba(99,102,241,0.15)', color: '#818cf8', letterSpacing: '0.04em' }}>
                          {ep.method}
                        </span>
                        <code className="text-xs text-white/70 font-mono">{ep.path}</code>
                      </div>
                      <p className="text-[11px] mt-0.5" style={{ color: 'var(--fg-faint)' }}>{ep.desc}</p>
                    </div>
                    {isOpen
                      ? <ChevronUp size={13} style={{ color: 'var(--fg-faint)' }} />
                      : <ChevronDown size={13} style={{ color: 'var(--fg-faint)' }} />
                    }
                  </button>

                  {isOpen && (
                    <div className="px-4 pb-4 pt-1" style={{ borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                      <div className="relative">
                        <pre className="text-[11px] font-mono leading-relaxed overflow-x-auto p-3 rounded-lg"
                          style={{ background: 'var(--bg-input)', color: 'var(--fg-dim)', border: '1px solid var(--border)' }}>
                          {curlSnippet}
                        </pre>
                        <button
                          onClick={() => copyText(curlSnippet, ep.path)}
                          className="absolute top-2 right-2 p-1.5 rounded-lg transition-colors"
                          style={{ background: 'var(--bg-surface)' }}>
                          {copiedSnippet === ep.path
                            ? <Check size={11} className="text-emerald-400" />
                            : <Copy size={11} style={{ color: 'var(--fg-dim)' }} />
                          }
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>

        {/* Auth note */}
        <div className="rounded-xl px-4 py-3.5 text-xs leading-relaxed"
          style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-sub)', color: 'var(--fg-faint)' }}>
          All requests require{' '}
          <code className="text-indigo-400 font-mono">Authorization: Bearer syllo_live_...</code>
          {' '}header · Free tier: <strong className="text-white/40">200 requests/day</strong> per key
        </div>

      </div>

      <ConfirmDialog
        open={!!confirmRevoke}
        title="Revoke API Key"
        description={`Are you sure you want to revoke "${confirmRevoke?.name}"? This action cannot be undone.`}
        confirmLabel="Revoke"
        loading={!!revoking}
        onClose={() => setConfirmRevoke(null)}
        onConfirm={() => { if (confirmRevoke) revokeKey(confirmRevoke.id) }}
      />
    </div>
  )
}
