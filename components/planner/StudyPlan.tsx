'use client'

import { Badge } from '@/components/ui/badge'
import { formatMinutes } from '@/lib/utils'
import { Clock, BookOpen } from 'lucide-react'

interface Session {
  item: {
    title: string
    course: string
    type: string
    label: string
    daysLeft: number
  }
  allocatedMinutes: number
}

interface StudyPlanProps {
  sessions: Session[]
  totalMinutes: number
  rationale?: string
}

export default function StudyPlan({ sessions, totalMinutes, rationale }: StudyPlanProps) {
  if (sessions.length === 0) {
    return (
      <div className="text-center py-8">
        <BookOpen size={32} className="text-zinc-700 mx-auto mb-2" />
        <p className="text-zinc-500 text-sm">No study sessions planned. Generate a plan to get started.</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {rationale && (
        <p className="text-sm text-zinc-400 bg-zinc-800/50 rounded-xl p-3.5">{rationale}</p>
      )}
      <div className="flex items-center justify-between text-xs text-zinc-500 mb-2">
        <span>{sessions.length} sessions planned</span>
        <span>{formatMinutes(totalMinutes)} total</span>
      </div>
      <div className="space-y-2">
        {sessions.map((s, i) => (
          <div key={i} className="flex items-center gap-3 p-3.5 bg-zinc-800/30 border border-zinc-800 rounded-xl">
            <div className="w-7 h-7 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-xs font-bold text-indigo-400 flex-shrink-0">
              {i + 1}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium text-zinc-200 truncate">{s.item.title}</div>
              <div className="text-xs text-zinc-500">{s.item.course} · {s.item.daysLeft}d remaining</div>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1 text-xs text-zinc-400">
                <Clock size={11} />
                {formatMinutes(s.allocatedMinutes)}
              </div>
              <Badge variant={s.item.label === 'critical' ? 'danger' : s.item.label === 'high' ? 'warning' : 'default'}>
                {s.item.label}
              </Badge>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
