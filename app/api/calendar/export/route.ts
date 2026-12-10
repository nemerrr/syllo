import { createServerSupabaseClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

function escapeIcal(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n')
}

function formatDate(dateStr: string): string {
  // Convert to YYYYMMDD format for all-day events
  return dateStr.replace(/-/g, '').slice(0, 8)
}

function formatDateTime(dateStr: string): string {
  // Convert ISO to YYYYMMDDTHHMMSSZ
  const d = new Date(dateStr)
  return d.toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z')
}

export async function GET() {
  const supabase = createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const [assignRes, examRes, sessionsRes] = await Promise.all([
    supabase.from('assignments').select('id, title, due_date, importance, courses(name)').eq('user_id', user.id).neq('status', 'submitted'),
    supabase.from('exams').select('id, title, exam_date, exam_time, location, courses(name)').eq('user_id', user.id),
    supabase.from('study_sessions').select('id, title, scheduled_start, scheduled_end, courses(name)').eq('user_id', user.id),
  ])

  type CourseRef = { name: string } | null
  const getCourse = (c: unknown): CourseRef => c as CourseRef

  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Syllo//Calendar//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:Syllo Academic Calendar',
  ]

  // Assignments as all-day events
  for (const a of assignRes.data || []) {
    const courseName = getCourse(a.courses)?.name || 'Unknown'
    const nextDay = new Date(a.due_date + 'T00:00:00')
    nextDay.setDate(nextDay.getDate() + 1)
    const nextDayStr = nextDay.toISOString().slice(0, 10).replace(/-/g, '')

    lines.push(
      'BEGIN:VEVENT',
      `UID:assign-${a.id}@syllo`,
      `DTSTART;VALUE=DATE:${formatDate(a.due_date)}`,
      `DTEND;VALUE=DATE:${nextDayStr}`,
      `SUMMARY:${escapeIcal(`[Assignment] ${a.title}`)}`,
      `DESCRIPTION:${escapeIcal(`Course: ${courseName}${a.importance ? `\\nPriority: ${a.importance}` : ''}`)}`,
      'END:VEVENT',
    )
  }

  // Exams
  for (const e of examRes.data || []) {
    const courseName = getCourse(e.courses)?.name || 'Unknown'
    if (e.exam_time) {
      // Timed event: use datetime
      const dt = new Date(`${e.exam_date}T${e.exam_time}`)
      const end = new Date(dt.getTime() + 2 * 60 * 60 * 1000) // 2hr default
      lines.push(
        'BEGIN:VEVENT',
        `UID:exam-${e.id}@syllo`,
        `DTSTART:${formatDateTime(dt.toISOString())}`,
        `DTEND:${formatDateTime(end.toISOString())}`,
        `SUMMARY:${escapeIcal(`[Exam] ${e.title}`)}`,
        `DESCRIPTION:${escapeIcal(`Course: ${courseName}`)}`,
        ...(e.location ? [`LOCATION:${escapeIcal(e.location)}`] : []),
        'END:VEVENT',
      )
    } else {
      // All-day event
      const nextDay = new Date(e.exam_date + 'T00:00:00')
      nextDay.setDate(nextDay.getDate() + 1)
      const nextDayStr = nextDay.toISOString().slice(0, 10).replace(/-/g, '')
      lines.push(
        'BEGIN:VEVENT',
        `UID:exam-${e.id}@syllo`,
        `DTSTART;VALUE=DATE:${formatDate(e.exam_date)}`,
        `DTEND;VALUE=DATE:${nextDayStr}`,
        `SUMMARY:${escapeIcal(`[Exam] ${e.title}`)}`,
        `DESCRIPTION:${escapeIcal(`Course: ${courseName}`)}`,
        ...(e.location ? [`LOCATION:${escapeIcal(e.location)}`] : []),
        'END:VEVENT',
      )
    }
  }

  // Study sessions
  for (const s of sessionsRes.data || []) {
    const courseName = getCourse(s.courses)?.name || 'Unknown'
    const start = new Date(s.scheduled_start)
    const end = s.scheduled_end ? new Date(s.scheduled_end) : new Date(start.getTime() + 60 * 60 * 1000)
    lines.push(
      'BEGIN:VEVENT',
      `UID:session-${s.id}@syllo`,
      `DTSTART:${formatDateTime(start.toISOString())}`,
      `DTEND:${formatDateTime(end.toISOString())}`,
      `SUMMARY:${escapeIcal(`[Study] ${s.title}`)}`,
      `DESCRIPTION:${escapeIcal(`Course: ${courseName}`)}`,
      'END:VEVENT',
    )
  }

  lines.push('END:VCALENDAR')

  return new Response(lines.join('\r\n'), {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': 'attachment; filename="syllo-calendar.ics"',
    },
  })
}
