'use client'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Clock, Play, CheckCircle, XCircle } from 'lucide-react'

interface StudySessionProps {
  session: {
    id: string
    title: string
    scheduled_start: string
    scheduled_end: string
    status: string
    courses?: { name: string; color: string }
  }
  onStart?: (id: string) => void
  onComplete?: (id: string) => void
  onMiss?: (id: string) => void
}

export default function StudySession({ session, onStart, onComplete, onMiss }: StudySessionProps) {
  const start = new Date(session.scheduled_start)
  const end = new Date(session.scheduled_end)
  const durationMs = end.getTime() - start.getTime()
  const durationMin = Math.round(durationMs / 60000)

  const statusColors = {
    planned: 'default',
    in_progress: 'info',
    completed: 'success',
    missed: 'danger',
  } as const

  return (
    <div className="flex items-center gap-3 p-3.5 bg-zinc-800/30 border border-zinc-800 rounded-xl hover:border-zinc-700 transition-colors">
      <div
        className="w-1.5 h-12 rounded-full flex-shrink-0"
        style={{ backgroundColor: (session.courses as { color: string } | undefined)?.color || '#6366f1' }}
      />
      <div className="flex-1 min-w-0">
        <div className="text-sm font-medium text-zinc-200 truncate">{session.title}</div>
        <div className="text-xs text-zinc-500">
          {start.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })} —{' '}
          {end.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
        </div>
        <div className="flex items-center gap-2 mt-1">
          <div className="flex items-center gap-1 text-xs text-zinc-500">
            <Clock size={10} />
            {durationMin}m
          </div>
          {session.courses && <span className="text-xs text-zinc-600">{(session.courses as { name: string }).name}</span>}
        </div>
      </div>
      <div className="flex items-center gap-2 flex-shrink-0">
        <Badge variant={statusColors[session.status as keyof typeof statusColors] || 'default'}>
          {session.status}
        </Badge>
        {session.status === 'planned' && (
          <div className="flex gap-1">
            {onStart && (
              <Button variant="ghost" size="sm" onClick={() => onStart(session.id)} title="Start">
                <Play size={13} />
              </Button>
            )}
            {onMiss && (
              <Button variant="ghost" size="sm" onClick={() => onMiss(session.id)} title="Mark missed">
                <XCircle size={13} />
              </Button>
            )}
          </div>
        )}
        {session.status === 'in_progress' && onComplete && (
          <Button variant="ghost" size="sm" onClick={() => onComplete(session.id)}>
            <CheckCircle size={13} className="text-emerald-400" />
          </Button>
        )}
      </div>
    </div>
  )
}
