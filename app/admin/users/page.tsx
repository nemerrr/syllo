'use client'

import { useEffect, useState } from 'react'
import { Send, X, Mail, Users, Search, BookOpen, FileText, MessageSquare, GraduationCap, Clock, ChevronDown, ChevronUp, Zap, RotateCcw, Crown } from 'lucide-react'
import { parseLocalDate, formatDate } from '@/lib/utils'

interface Student {
  id: string
  email: string
  created_at: string
  last_sign_in: string | null
  full_name: string | null
  university: string | null
  major: string | null
  year: number | null
  semester: string | null
  plan: string | null
  has_profile: boolean
  credits_used_today: number
  courses: string[]
  documents_count: number
  ai_messages: number
  quizzes_taken: number
  assignments_count: number
  last_active: string | null
}

function timeAgo(date: string | null) {
  if (!date) return 'Never'
  const diff = Date.now() - new Date(date).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 60) return `${mins}m ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days}d ago`
  return parseLocalDate(date).toLocaleDateString()
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<Student[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [expanded, setExpanded] = useState<string | null>(null)

  // Email modal
  const [showEmail, setShowEmail] = useState(false)
  const [emailTo, setEmailTo] = useState<string[]>([])
  const [emailSubject, setEmailSubject] = useState('')
  const [emailMessage, setEmailMessage] = useState('')
  const [sending, setSending] = useState(false)
  const [sendResult, setSendResult] = useState<{ ok: boolean; msg: string } | null>(null)

  // Bulk select
  const [selected, setSelected] = useState<Set<string>>(new Set())

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch('/api/admin/users')
        const data = res.ok ? await res.json() : { users: [] }
        setUsers(data.users || [])
      } catch {
        setUsers([])
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  const filtered = users.filter(u => {
    const q = search.toLowerCase()
    return !q ||
      (u.full_name || '').toLowerCase().includes(q) ||
      (u.email || '').toLowerCase().includes(q) ||
      (u.university || '').toLowerCase().includes(q) ||
      (u.major || '').toLowerCase().includes(q) ||
      u.courses.some(c => c.toLowerCase().includes(q))
  })

  function toggleSelect(id: string) {
    setSelected(prev => {
      const next = new Set(prev)
      if (next.has(id)) { next.delete(id) } else { next.add(id) }
      return next
    })
  }

  function selectAll() {
    if (selected.size === filtered.length) {
      setSelected(new Set())
    } else {
      setSelected(new Set(filtered.map(u => u.id)))
    }
  }

  function openEmailModal(targets?: string[]) {
    const emails = targets
      ? targets
      : users.filter(u => selected.has(u.id) && u.email).map(u => u.email)
    if (emails.length === 0) return
    setEmailTo(emails)
    setEmailSubject('')
    setEmailMessage('')
    setSendResult(null)
    setShowEmail(true)
  }

  async function sendEmail() {
    if (!emailSubject.trim() || !emailMessage.trim()) return
    setSending(true)
    setSendResult(null)
    try {
      const res = await fetch('/api/admin/send-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: emailTo,
          subject: emailSubject,
          message: emailMessage,
        }),
      })
      if (res.ok) {
        setSendResult({ ok: true, msg: `Sent to ${emailTo.length} recipient(s)` })
        setTimeout(() => setShowEmail(false), 1500)
      } else {
        const err = await res.json()
        setSendResult({ ok: false, msg: err.error || 'Failed to send' })
      }
    } catch {
      setSendResult({ ok: false, msg: 'Network error' })
    }
    setSending(false)
  }

  // Credit management actions
  async function resetCredits(userId: string) {
    try {
      const res = await fetch('/api/admin/credits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'reset_credits', userId }),
      })
      if (res.ok) {
        setUsers(prev => prev.map(u => u.id === userId ? { ...u, credits_used_today: 0 } : u))
      }
    } catch { /* network error — silently fail */ }
  }

  async function changePlan(userId: string, newPlan: string) {
    try {
      const res = await fetch('/api/admin/credits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'change_plan', userId, value: newPlan }),
      })
      if (res.ok) {
        setUsers(prev => prev.map(u => u.id === userId ? { ...u, plan: newPlan } : u))
      }
    } catch { /* network error — silently fail */ }
  }

  // Summary stats
  const totalMessages = users.reduce((s, u) => s + u.ai_messages, 0)
  const totalDocs = users.reduce((s, u) => s + u.documents_count, 0)
  const activeUsers = users.filter(u => u.ai_messages > 0 || u.documents_count > 0).length
  const proUsers = users.filter(u => u.plan === 'pro' || u.plan === 'plus').length

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-6 pt-12 md:pt-0">
        <div>
          <h1 className="text-2xl font-bold text-zinc-100">Students</h1>
          <p className="text-sm text-zinc-500 mt-1">
            {users.length} registered &middot; {activeUsers} active &middot; {proUsers} pro &middot; {totalMessages} AI messages &middot; {totalDocs} docs
          </p>
        </div>
        <div className="flex gap-2">
          {selected.size > 0 && (
            <button
              onClick={() => openEmailModal()}
              className="flex items-center gap-2 px-4 py-2 bg-indigo-500 hover:bg-indigo-400 text-white text-sm font-medium rounded-lg transition-colors"
            >
              <Mail size={14} />
              Email {selected.size} selected
            </button>
          )}
          <button
            onClick={() => openEmailModal(users.filter(u => u.email).map(u => u.email))}
            className="flex items-center gap-2 px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-sm font-medium rounded-lg transition-colors"
          >
            <Users size={14} />
            Email All
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="relative mb-4">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
        <input
          type="text"
          placeholder="Search by name, email, university, course..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="w-full pl-9 pr-4 py-2.5 bg-zinc-900 border border-zinc-800 rounded-lg text-sm text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-zinc-600"
        />
      </div>

      {loading ? (
        <div className="text-center py-16 text-zinc-600">Loading...</div>
      ) : (
        <>
          {/* Select all */}
          <div className="flex items-center gap-3 mb-3 px-1">
            <input
              type="checkbox"
              checked={selected.size === filtered.length && filtered.length > 0}
              onChange={selectAll}
              className="rounded"
            />
            <span className="text-xs text-zinc-500">
              {selected.size > 0 ? `${selected.size} selected` : 'Select all'}
            </span>
          </div>

          <div className="grid gap-2">
            {filtered.map(u => (
              <div key={u.id} className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
                {/* Main row */}
                <div className="p-4 flex items-center gap-4">
                  <input
                    type="checkbox"
                    checked={selected.has(u.id)}
                    onChange={() => toggleSelect(u.id)}
                    className="rounded shrink-0"
                  />

                  {/* Avatar */}
                  <div className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${u.has_profile ? 'bg-indigo-500/20 text-indigo-300' : 'bg-zinc-800 text-zinc-500'}`}>
                    {(u.full_name || u.email)[0]?.toUpperCase()}
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-zinc-100 text-sm truncate">
                        {u.full_name || 'No name'}
                      </span>
                      <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                        u.plan === 'pro' || u.plan === 'plus'
                          ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30'
                          : 'bg-zinc-800 text-zinc-500 border border-zinc-700'
                      }`}>
                        {u.plan === 'pro' || u.plan === 'plus' ? 'PRO' : 'FREE'}
                      </span>
                      {u.email === 'siline.chamssine@std.balamand.edu.lb' && (u.plan === 'pro' || u.plan === 'plus') && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-violet-500/15 text-violet-400 border border-violet-500/20">
                          gifted by habib
                        </span>
                      )}
                      {!u.has_profile && (
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-400">NO PROFILE</span>
                      )}
                    </div>
                    <div className="text-xs text-zinc-400 truncate">{u.email}</div>
                  </div>

                  {/* Quick stats */}
                  <div className="hidden md:flex items-center gap-4 shrink-0">
                    <div className="flex items-center gap-1.5 text-xs" title="Courses">
                      <BookOpen size={12} className="text-emerald-400" />
                      <span className="text-zinc-400">{u.courses.length}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs" title="Documents">
                      <FileText size={12} className="text-amber-400" />
                      <span className="text-zinc-400">{u.documents_count}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs" title="AI Messages">
                      <MessageSquare size={12} className="text-purple-400" />
                      <span className="text-zinc-400">{u.ai_messages}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs" title="Quizzes">
                      <GraduationCap size={12} className="text-blue-400" />
                      <span className="text-zinc-400">{u.quizzes_taken}</span>
                    </div>
                  </div>

                  {/* Last active */}
                  <div className="hidden sm:flex items-center gap-1.5 text-xs text-zinc-600 shrink-0 w-20" title="Last active">
                    <Clock size={11} />
                    {timeAgo(u.last_active)}
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1 shrink-0">
                    {u.email && (
                      <button
                        onClick={() => openEmailModal([u.email])}
                        className="p-2 rounded-lg hover:bg-zinc-800 text-zinc-500 hover:text-zinc-300 transition-colors"
                        title="Send email"
                      >
                        <Send size={13} />
                      </button>
                    )}
                    <button
                      onClick={() => setExpanded(expanded === u.id ? null : u.id)}
                      className="p-2 rounded-lg hover:bg-zinc-800 text-zinc-500 hover:text-zinc-300 transition-colors"
                      title="Details"
                    >
                      {expanded === u.id ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                    </button>
                  </div>
                </div>

                {/* Expanded details */}
                {expanded === u.id && (
                  <div className="px-4 pb-4 pt-0 border-t border-zinc-800/50">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-3">
                      <div>
                        <div className="text-[10px] text-zinc-600 uppercase tracking-wider mb-1">University</div>
                        <div className="text-sm text-zinc-300">{u.university || '—'}</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-zinc-600 uppercase tracking-wider mb-1">Major</div>
                        <div className="text-sm text-zinc-300">{u.major || '—'}</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-zinc-600 uppercase tracking-wider mb-1">Year / Semester</div>
                        <div className="text-sm text-zinc-300">{u.year ? `Year ${u.year}` : '—'} {u.semester ? `· ${u.semester}` : ''}</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-zinc-600 uppercase tracking-wider mb-1">Plan</div>
                        <div className="text-sm text-zinc-300">{u.plan === 'pro' || u.plan === 'plus' ? 'Pro' : 'Free'}</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-zinc-600 uppercase tracking-wider mb-1">Signed up</div>
                        <div className="text-sm text-zinc-300">{formatDate(u.created_at)}</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-zinc-600 uppercase tracking-wider mb-1">Last sign in</div>
                        <div className="text-sm text-zinc-300">{u.last_sign_in ? timeAgo(u.last_sign_in) : 'Never'}</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-zinc-600 uppercase tracking-wider mb-1">Assignments</div>
                        <div className="text-sm text-zinc-300">{u.assignments_count}</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-zinc-600 uppercase tracking-wider mb-1">Last active</div>
                        <div className="text-sm text-zinc-300">{timeAgo(u.last_active)}</div>
                      </div>
                    </div>

                    {/* Credit management */}
                    <div className="mt-4 p-3 rounded-xl bg-zinc-800/50 border border-zinc-700/50">
                      <div className="text-[10px] text-zinc-600 uppercase tracking-wider mb-2.5">Credits & Plan</div>
                      <div className="flex items-center gap-4 flex-wrap">
                        <div className="flex items-center gap-2">
                          <Zap size={13} className="text-amber-400" />
                          <span className="text-sm text-zinc-300">
                            {u.credits_used_today}/{u.plan === 'pro' ? '\u221E' : '40'} used today
                          </span>
                        </div>
                        <button
                          onClick={() => resetCredits(u.id)}
                          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-zinc-700 hover:bg-zinc-600 text-zinc-300 transition-colors"
                        >
                          <RotateCcw size={11} /> Reset Credits
                        </button>
                        {u.plan === 'pro' || u.plan === 'plus' ? (
                          <button
                            onClick={() => changePlan(u.id, 'free')}
                            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 transition-colors"
                          >
                            Downgrade to Free
                          </button>
                        ) : (
                          <button
                            onClick={() => changePlan(u.id, 'pro')}
                            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-300 border border-indigo-500/20 transition-colors"
                          >
                            <Crown size={11} /> Upgrade to Pro
                          </button>
                        )}
                      </div>
                    </div>

                    {u.courses.length > 0 && (
                      <div className="mt-3">
                        <div className="text-[10px] text-zinc-600 uppercase tracking-wider mb-1.5">Courses</div>
                        <div className="flex flex-wrap gap-1.5">
                          {u.courses.map(c => (
                            <span key={c} className="text-[11px] px-2 py-1 rounded-lg bg-zinc-800 text-zinc-400">{c}</span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Activity bar */}
                    <div className="mt-3 flex items-center gap-3">
                      <div className="text-[10px] text-zinc-600 uppercase tracking-wider">Activity</div>
                      <div className="flex-1 h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-indigo-500 rounded-full transition-all"
                          style={{ width: `${Math.min((u.ai_messages / Math.max(...users.map(x => x.ai_messages), 1)) * 100, 100)}%` }}
                        />
                      </div>
                      <span className="text-[10px] text-zinc-500">{u.ai_messages} msgs</span>
                    </div>
                  </div>
                )}
              </div>
            ))}
            {filtered.length === 0 && (
              <div className="text-center py-16 text-zinc-600">
                {search ? 'No matching users' : 'No students registered yet'}
              </div>
            )}
          </div>
        </>
      )}

      {/* Email Modal */}
      {showEmail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4" onClick={() => setShowEmail(false)} onKeyDown={e => { if (e.key === 'Escape') setShowEmail(false) }} tabIndex={-1} ref={(el: HTMLDivElement | null) => el?.focus()} role="dialog" aria-modal="true">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-lg shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between p-5 border-b border-zinc-800">
              <div>
                <h2 className="text-lg font-bold text-zinc-100">Send Email</h2>
                <p className="text-xs text-zinc-500 mt-0.5">
                  From habib@syllolb.com &middot; To {emailTo.length} recipient(s)
                </p>
              </div>
              <button onClick={() => setShowEmail(false)} className="p-1.5 rounded-lg hover:bg-zinc-800 text-zinc-500">
                <X size={16} />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="flex flex-wrap gap-1.5 max-h-20 overflow-y-auto">
                {emailTo.map(e => (
                  <span key={e} className="text-[11px] px-2 py-1 rounded-full bg-zinc-800 text-zinc-400">{e}</span>
                ))}
              </div>

              <input
                type="text"
                placeholder="Subject"
                value={emailSubject}
                onChange={e => setEmailSubject(e.target.value)}
                className="w-full px-4 py-3 bg-zinc-800 border border-zinc-700 rounded-xl text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-indigo-500"
              />

              <textarea
                placeholder="Write your message..."
                value={emailMessage}
                onChange={e => setEmailMessage(e.target.value)}
                rows={6}
                className="w-full px-4 py-3 bg-zinc-800 border border-zinc-700 rounded-xl text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-indigo-500 resize-none"
              />

              {sendResult && (
                <div className={`text-sm px-3 py-2 rounded-lg ${sendResult.ok ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'}`}>
                  {sendResult.msg}
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 p-5 border-t border-zinc-800">
              <button
                onClick={() => setShowEmail(false)}
                className="px-4 py-2.5 text-sm text-zinc-400 hover:text-zinc-200 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={sendEmail}
                disabled={sending || !emailSubject.trim() || !emailMessage.trim()}
                className="flex items-center gap-2 px-5 py-2.5 bg-indigo-500 hover:bg-indigo-400 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-medium rounded-xl transition-colors"
              >
                <Send size={13} />
                {sending ? 'Sending...' : 'Send Email'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
