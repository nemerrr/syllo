'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { createClient } from '@/lib/supabase/client'
import { daysUntil, parseLocalDate } from '@/lib/utils'
import { CalendarDays, Plus, BookOpen, Download } from 'lucide-react'
import Link from 'next/link'

interface CalendarEvent {
  id: string
  title: string
  date: string
  type: 'exam' | 'assignment' | 'session'
  course: string
  color: string
  importance?: string
}

export default function CalendarPage() {
  const [events, setEvents] = useState<CalendarEvent[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      try {
        const supabase = createClient()
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) { window.location.href = '/login'; return }

        const [assignRes, examRes, sessionsRes] = await Promise.all([
          supabase.from('assignments').select('id, title, due_date, importance, courses(name, color)').eq('user_id', user.id).neq('status', 'submitted').gte('due_date', new Date().toISOString().split('T')[0]),
          supabase.from('exams').select('id, title, exam_date, courses(name, color)').eq('user_id', user.id).eq('status', 'upcoming').gte('exam_date', new Date().toISOString().split('T')[0]),
          supabase.from('study_sessions').select('id, title, scheduled_start, courses(name, color)').eq('user_id', user.id).gte('scheduled_start', new Date().toISOString()),
        ])

        type CourseRef = { name: string; color: string } | null
        const getCourse = (c: unknown): CourseRef => c as CourseRef

        const allEvents: CalendarEvent[] = [
          ...(assignRes.data || []).map(a => ({
            id: a.id,
            title: a.title,
            date: a.due_date,
            type: 'assignment' as const,
            course: getCourse(a.courses)?.name || 'Unknown',
            color: getCourse(a.courses)?.color || '#6366f1',
            importance: a.importance,
          })),
          ...(examRes.data || []).map(e => ({
            id: e.id,
            title: e.title,
            date: e.exam_date,
            type: 'exam' as const,
            course: getCourse(e.courses)?.name || 'Unknown',
            color: getCourse(e.courses)?.color || '#6366f1',
          })),
          ...(sessionsRes.data || []).map(s => ({
            id: s.id,
            title: s.title,
            date: s.scheduled_start,
            type: 'session' as const,
            course: getCourse(s.courses)?.name || 'Unknown',
            color: getCourse(s.courses)?.color || '#6366f1',
          })),
        ].sort((a, b) => parseLocalDate(a.date).getTime() - parseLocalDate(b.date).getTime())

        setEvents(allEvents)
      } catch {
        // Silently handle — page will show empty state
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  // Group by week
  const groupByDate = (evts: CalendarEvent[]) => {
    const groups: Record<string, CalendarEvent[]> = {}
    evts.forEach(e => {
      const date = parseLocalDate(e.date).toDateString()
      if (!groups[date]) groups[date] = []
      groups[date].push(e)
    })
    return groups
  }

  const grouped = groupByDate(events)
  const weeks = Object.keys(grouped).slice(0, 21) // Show ~3 weeks

  return (
    <div className="p-4 sm:p-6 max-w-4xl mx-auto">
      <div className="mb-8 flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-100">Calendar</h1>
          <p className="text-zinc-500 text-sm mt-1">All your upcoming events in one place</p>
        </div>
        {events.length > 0 && (
          <a
            href="/api/calendar/export"
            download="syllo-calendar.ics"
            className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-xl border transition-colors"
            style={{ background: 'var(--bg-surface)', borderColor: 'var(--border)', color: 'var(--fg-secondary)' }}
          >
            <Download size={15} />
            <span className="hidden sm:inline">Export</span>
          </a>
        )}
      </div>

      {loading ? (
        <div className="space-y-3">{[1,2,3,4].map(i => <div key={i} className="h-16 bg-zinc-900 rounded-xl animate-pulse" />)}</div>
      ) : events.length === 0 ? (
        <div className="text-center py-20">
          <CalendarDays size={40} className="text-zinc-700 mx-auto mb-3" />
          <p className="text-zinc-400 text-lg font-medium">Calendar is empty</p>
          <p className="text-zinc-600 text-sm mt-1">Add courses, assignments, and exams to see them here</p>
          <div className="mt-5 flex items-center justify-center gap-3">
            <Link href="/courses" className="inline-flex items-center gap-2 px-4 py-2.5 bg-indigo-500 hover:bg-indigo-600 text-white text-sm font-semibold rounded-xl transition-colors">
              <BookOpen size={14} />
              Add Courses
            </Link>
            <Link href="/courses" className="inline-flex items-center gap-2 px-4 py-2.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-sm font-medium rounded-xl border border-zinc-700 transition-colors">
              <Plus size={14} />
              Add Assignment
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {weeks.map(dateStr => {
            const dayEvents = grouped[dateStr]
            const date = new Date(dateStr)
            const days = daysUntil(date)
            const isToday = days === 0
            const isPast = days < 0

            return (
              <div key={dateStr} className={`flex gap-4 ${isPast ? 'opacity-40' : ''}`}>
                {/* Date column */}
                <div className={`w-16 flex-shrink-0 text-right pt-1 ${isToday ? 'text-indigo-400' : 'text-zinc-500'}`}>
                  <div className="text-lg font-bold">{date.getDate()}</div>
                  <div className="text-xs">{date.toLocaleDateString('en-US', { weekday: 'short' })}</div>
                  {isToday && <div className="text-[10px] text-indigo-400 font-medium mt-0.5">Today</div>}
                </div>

                {/* Events */}
                <div className="flex-1 space-y-1.5">
                  {dayEvents.map(event => (
                    <Card key={event.id} className={`border-l-4 ${isToday ? 'border-l-indigo-500' : ''}`} style={{ borderLeftColor: event.color }}>
                      <CardContent className="py-2.5 px-3.5">
                        <div className="flex items-center gap-2">
                          <div className="flex-1">
                            <div className="text-sm font-medium text-zinc-200">{event.title}</div>
                            <div className="text-xs text-zinc-500">{event.course}</div>
                          </div>
                          <Badge variant={
                            event.type === 'exam' ? 'danger' :
                            event.type === 'session' ? 'info' : 'default'
                          }>
                            {event.type}
                          </Badge>
                          {days > 0 && (
                            <span className={`text-xs ${days <= 2 ? 'text-red-400' : days <= 5 ? 'text-amber-400' : 'text-zinc-500'}`}>
                              {days}d
                            </span>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
