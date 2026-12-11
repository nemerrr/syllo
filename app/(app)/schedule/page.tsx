'use client'

import { useState, useEffect, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Plus, X, Loader2, GraduationCap, Image as ImageIcon, AlertCircle } from 'lucide-react'
import { getUniversityShortName } from '@/lib/universities'
import { toast } from 'sonner'
import SwipeableRow from '@/components/ui/SwipeableRow'

interface Course { id: string; name: string; code?: string; color?: string; icon?: string; professor?: string }
interface ScheduleEntry {
  id: string
  course_id: string
  day_of_week: string
  start_time: string
  end_time: string
  room?: string
  section?: string
  courses?: { name: string; code?: string; color?: string; icon?: string; professor?: string }
}

const DAYS = [
  { key: 'mon', label: 'Monday', short: 'MON' },
  { key: 'tue', label: 'Tuesday', short: 'TUE' },
  { key: 'wed', label: 'Wednesday', short: 'WED' },
  { key: 'thu', label: 'Thursday', short: 'THU' },
  { key: 'fri', label: 'Friday', short: 'FRI' },
  { key: 'sat', label: 'Saturday', short: 'SAT' },
  { key: 'sun', label: 'Sunday', short: 'SUN' },
  { key: 'sat', label: 'Saturday', short: 'SAT' },
]

const HOURS = Array.from({ length: 13 }, (_, i) => i + 7) // 7 AM to 7 PM
const GRID_START = 7 * 60 // 7:00 AM in minutes
const GRID_END = 20 * 60  // 8:00 PM in minutes
const GRID_HEIGHT = 780   // px total height

function timeToMinutes(t: string) {
  const [h, m] = t.split(':').map(Number)
  return h * 60 + m
}

function minutesToPx(minutes: number) {
  return ((minutes - GRID_START) / (GRID_END - GRID_START)) * GRID_HEIGHT
}

function formatTime(t: string) {
  const [h, m] = t.split(':').map(Number)
  const ampm = h >= 12 ? 'PM' : 'AM'
  const hour = h % 12 || 12
  return `${hour}:${m.toString().padStart(2, '0')} ${ampm}`
}

export default function SchedulePage() {
  const [schedule, setSchedule] = useState<ScheduleEntry[]>([])
  const [courses, setCourses] = useState<Course[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [exporting, setExporting] = useState(false)
  const [mobileDay, setMobileDay] = useState(() => {
    const days = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']
    const today = days[new Date().getDay()]
    return DAYS.find(d => d.key === today)?.key || 'mon'
  })
  const scheduleRef = useRef<HTMLDivElement>(null)
  const [profile, setProfile] = useState<{ full_name?: string; university?: string } | null>(null)
  const [form, setForm] = useState({
    course_id: '',
    days: [] as string[],
    start_time: '08:00',
    end_time: '09:15',
    room: '',
    section: 'Sec A',
  })

  useEffect(() => {
    load()
  }, [])

  async function load() {
    try {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { window.location.href = '/login'; return }

      const [schedRes, coursesRes, profileRes] = await Promise.all([
        fetch('/api/schedule').then(r => r.json()).catch(() => []),
        supabase.from('courses').select('id,name,code,color,icon,professor').eq('is_active', true).eq('user_id', user.id),
        supabase.from('student_profiles').select('full_name,university').eq('user_id', user.id).single(),
      ])

      setSchedule(Array.isArray(schedRes) ? schedRes : [])
      setCourses(coursesRes.data || [])
      setProfile(profileRes.data)
      if (coursesRes.data?.[0]) setForm(f => ({ ...f, course_id: coursesRes.data![0].id }))
    } catch {
      toast.error('Failed to load schedule')
    } finally {
      setLoading(false)
    }
  }

  async function addClasses() {
    if (!form.course_id || form.days.length === 0) return
    setSaving(true)
    setFormError('')
    try {
      const results = await Promise.all(
        form.days.map(day =>
          fetch('/api/schedule', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              course_id: form.course_id,
              day_of_week: day,
              start_time: form.start_time,
              end_time: form.end_time,
              room: form.room || null,
              section: form.section || null,
            }),
          }).then(r => r.json())
        )
      )
      const failed = results.find(r => r.error)
      if (failed) {
        setFormError(failed.error || 'Failed to save. Try again.')
        setSaving(false)
        return
      }
      await load()
      setShowForm(false)
      setForm(f => ({ ...f, days: [], room: '', section: 'Sec A' }))
      toast.success('Class added to schedule')
    } catch {
      setFormError('Something went wrong. Check your connection and try again.')
    } finally {
      setSaving(false)
    }
  }

  async function deleteEntry(id: string) {
    try {
      const res = await fetch(`/api/schedule?id=${id}`, { method: 'DELETE' })
      if (!res.ok) { toast.error('Failed to delete entry'); return }
      setSchedule(prev => prev.filter(e => e.id !== id))
    } catch {
      toast.error('Failed to delete entry')
    }
  }

  async function saveAsImage() {
    if (!scheduleRef.current) return
    setExporting(true)
    try {
      const html2canvas = (await import('html2canvas')).default
      const bgColor = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() || '#09090f'
      const canvas = await html2canvas(scheduleRef.current, {
        backgroundColor: bgColor,
        scale: 2,
        useCORS: true,
        logging: false,
      })
      const link = document.createElement('a')
      link.download = `syllo-schedule-${new Date().toISOString().slice(0, 10)}.png`
      link.href = canvas.toDataURL('image/png')
      link.click()
      toast.success('Schedule saved as image')
    } catch {
      toast.error('Could not save image. Try again.')
    } finally {
      setExporting(false)
    }
  }

  function toggleDay(day: string) {
    setForm(f => ({
      ...f,
      days: f.days.includes(day) ? f.days.filter(d => d !== day) : [...f.days, day],
    }))
  }

  // Get unique courses in schedule for the legend
  const scheduledCourseIds = Array.from(new Set(schedule.map(e => e.course_id)))
  const scheduledCourses = scheduledCourseIds.map(id => {
    const entry = schedule.find(e => e.course_id === id)
    return entry?.courses
  }).filter(Boolean)

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 size={24} className="animate-spin text-indigo-400" />
      </div>
    )
  }

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto">

      {/* Action bar — outside the export ref */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-indigo-500 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-500/30">
            <GraduationCap size={18} className="text-white" />
          </div>
          <div>
            <h1 className="font-black text-zinc-100 text-sm tracking-tight leading-none">
              {profile?.full_name || 'My Schedule'}
            </h1>
            <div className="text-xs text-indigo-400 font-semibold mt-0.5">
              {profile?.university || 'Syllo Academic OS'}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button
            onClick={saveAsImage}
            disabled={exporting}
            className="flex flex-1 sm:flex-auto items-center justify-center gap-2 px-4 py-2 border border-zinc-700 rounded-xl text-sm text-zinc-400 hover:text-zinc-200 hover:border-zinc-600 transition-colors disabled:opacity-50"
          >
            {exporting ? <Loader2 size={14} className="animate-spin" /> : <ImageIcon size={14} />}
            {exporting ? 'Saving…' : 'Save as Image'}
          </button>
          <button
            onClick={() => { setShowForm(true); setFormError(''); setForm(f => ({ ...f, days: [], room: '', section: 'Sec A' })) }}
            className="flex flex-1 sm:flex-auto items-center justify-center gap-2 px-4 py-2 bg-indigo-500 hover:bg-indigo-400 text-white rounded-xl text-sm font-semibold transition-colors"
          >
            <Plus size={16} /> Add Class
          </button>
        </div>
      </div>

      {/* Export area — only this gets captured */}
      <div ref={scheduleRef} className="rounded-2xl p-6" style={{ background: 'var(--bg)' }}>

      {/* Export header — clean branding, no buttons */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-indigo-500 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-500/30">
            <GraduationCap size={20} className="text-white" />
          </div>
          <div>
            <div className="font-black text-zinc-100 text-base tracking-tight leading-none">
              {profile?.full_name || 'My Schedule'}
            </div>
            <div className="text-xs text-indigo-400 font-semibold mt-0.5">
              {profile?.university || 'Syllo Academic OS'}
            </div>
          </div>
        </div>
        {profile?.university && (
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl"
            style={{ background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.2)' }}>
            <div className="w-5 h-5 rounded-md bg-indigo-500/20 flex items-center justify-center">
              <span className="text-[10px] font-black text-indigo-400 tracking-tight">
                {(getUniversityShortName(profile.university) || profile.university.slice(0, 3)).toUpperCase()}
              </span>
            </div>
            <span className="text-xs font-semibold text-indigo-300">
              {getUniversityShortName(profile.university) || profile.university}
            </span>
          </div>
        )}
      </div>

      {/* Course legend */}
      {scheduledCourses.length > 0 && (
        <div className="flex items-center gap-2 flex-wrap mb-5">
          <span className="text-xs text-zinc-500 font-medium uppercase tracking-wider mr-1">MY COURSES</span>
          {scheduledCourses.map((c, i) => (
            <div key={i} className="flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-semibold" style={{
              background: (c?.color || '#6366f1') + '18',
              borderColor: (c?.color || '#6366f1') + '40',
              color: c?.color || '#6366f1',
            }}>
              <div className="w-2 h-2 rounded-full" style={{ background: c?.color || '#6366f1' }} />
              {c?.code || c?.name}
            </div>
          ))}
        </div>
      )}

      {/* ── Mobile: single-day view ── */}
      <div className="sm:hidden">
        {/* Day selector pills */}
        <div className="flex gap-1.5 mb-4 overflow-x-auto scrollbar-hide pb-1">
          {DAYS.map(day => {
            const hasClasses = schedule.some(e => e.day_of_week === day.key)
            return (
              <button
                key={day.key}
                onClick={() => setMobileDay(day.key)}
                className={`px-4 py-2.5 rounded-xl text-xs font-bold tracking-wide shrink-0 transition-all min-w-[52px] ${
                  mobileDay === day.key
                    ? 'bg-indigo-500/20 border border-indigo-500/40 text-indigo-400'
                    : hasClasses
                      ? 'bg-zinc-900 border border-zinc-800 text-zinc-300'
                      : 'bg-zinc-900 border border-zinc-800 text-zinc-600'
                }`}
              >
                {day.short}
              </button>
            )
          })}
        </div>

        {/* Classes for selected day */}
        <div className="space-y-3">
          {schedule.filter(e => e.day_of_week === mobileDay).length === 0 && (
            <div className="text-center py-10 text-zinc-500 text-sm">No classes on {DAYS.find(d => d.key === mobileDay)?.label}</div>
          )}
          {schedule
            .filter(e => e.day_of_week === mobileDay)
            .sort((a, b) => timeToMinutes(a.start_time) - timeToMinutes(b.start_time))
            .map(entry => {
              const color = entry.courses?.color || '#6366f1'
              return (
                <SwipeableRow key={entry.id} onDelete={() => deleteEntry(entry.id)}>
                  <div className="relative bg-zinc-900 border rounded-2xl p-4 group" style={{ borderColor: color + '40', borderLeftWidth: 4, borderLeftColor: color }}>
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="font-bold text-sm" style={{ color }}>{entry.courses?.name || entry.courses?.code}</div>
                        {entry.section && <div className="text-xs text-zinc-400 mt-0.5">Section {entry.section}</div>}
                        <div className="text-xs text-zinc-500 mt-1">{formatTime(entry.start_time)} – {formatTime(entry.end_time)}</div>
                        {entry.room && <div className="text-xs text-zinc-400 mt-0.5">{entry.room}</div>}
                        {entry.courses?.professor && <div className="text-xs text-zinc-500 mt-0.5">{entry.courses.professor}</div>}
                      </div>
                      <button
                        onClick={() => deleteEntry(entry.id)}
                        className="w-9 h-9 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 flex items-center justify-center shrink-0"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  </div>
                </SwipeableRow>
              )
            })}
        </div>
      </div>

      {/* ── Desktop: Weekly Grid ── */}
      <div className="hidden sm:block bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl overflow-hidden shadow-sm">

        {/* Day headers */}
        <div className="grid border-b border-zinc-200 dark:border-zinc-800" style={{ gridTemplateColumns: '64px repeat(6, 1fr)' }}>
          <div className="border-r border-zinc-200 dark:border-zinc-800 p-3" />
          {DAYS.map(day => {
            const hasClasses = schedule.some(e => e.day_of_week === day.key)
            return (
              <div key={day.key} className={`py-3 px-2 text-center border-r border-zinc-200 dark:border-zinc-800 last:border-r-0 ${hasClasses ? '' : 'opacity-40'}`}>
                <div className={`text-[11px] font-black tracking-widest uppercase ${hasClasses ? 'text-indigo-400' : 'text-zinc-500'}`}>
                  {day.short}
                </div>
              </div>
            )
          })}
        </div>

        {/* Time grid */}
        <div className="flex overflow-x-auto">
          {/* Time column */}
          <div className="shrink-0 w-16 border-r border-zinc-200 dark:border-zinc-800 relative" style={{ height: GRID_HEIGHT }}>
            {HOURS.map(hour => {
              const top = minutesToPx(hour * 60)
              return (
                <div key={hour} className="absolute right-2 text-[10px] text-zinc-400 dark:text-zinc-600 font-medium -translate-y-2" style={{ top }}>
                  {hour === 12 ? '12 PM' : hour < 12 ? `${hour} AM` : `${hour - 12} PM`}
                </div>
              )
            })}
          </div>

          {/* Day columns */}
          <div className="flex-1 grid" style={{ gridTemplateColumns: 'repeat(6, 1fr)' }}>
            {DAYS.map((day) => {
              const dayEntries = schedule.filter(e => e.day_of_week === day.key)
              return (
                <div
                  key={day.key}
                  className="relative border-r border-zinc-200 dark:border-zinc-800 last:border-r-0"
                  style={{ height: GRID_HEIGHT }}
                >
                  {/* Hour gridlines */}
                  {HOURS.map(hour => (
                    <div
                      key={hour}
                      className="absolute left-0 right-0 border-t border-zinc-100 dark:border-zinc-800/50"
                      style={{ top: minutesToPx(hour * 60) }}
                    />
                  ))}
                  {/* Half-hour gridlines */}
                  {HOURS.map(hour => (
                    <div
                      key={`${hour}-30`}
                      className="absolute left-0 right-0 border-t border-dashed border-zinc-100/60 dark:border-zinc-800/30"
                      style={{ top: minutesToPx(hour * 60 + 30) }}
                    />
                  ))}

                  {/* Class blocks */}
                  {dayEntries.map(entry => {
                    const startMin = timeToMinutes(entry.start_time)
                    const endMin = timeToMinutes(entry.end_time)
                    const top = minutesToPx(startMin)
                    const height = minutesToPx(endMin) - minutesToPx(startMin)
                    const color = entry.courses?.color || '#6366f1'
                    return (
                      <div
                        key={entry.id}
                        className="absolute left-1 right-1 rounded-lg overflow-hidden group cursor-default"
                        style={{
                          top: top + 1,
                          height: height - 2,
                          background: color + '18',
                          borderLeft: `3px solid ${color}`,
                        }}
                      >
                        <div className="p-1.5 h-full flex flex-col justify-between">
                          <div>
                            <div className="text-[11px] font-black leading-tight" style={{ color }}>
                              {entry.courses?.code || entry.courses?.name}
                              {entry.section && <span className="font-medium opacity-70"> ({entry.section})</span>}
                            </div>
                            {height > 50 && entry.room && (
                              <div className="text-[10px] font-semibold text-zinc-500 dark:text-zinc-400 mt-0.5">{entry.room}</div>
                            )}
                            {height > 65 && entry.courses?.professor && (
                              <div className="text-[10px] text-zinc-500 dark:text-zinc-400 truncate">{entry.courses.professor}</div>
                            )}
                            {height > 50 && (
                              <div className="text-[10px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                                {formatTime(entry.start_time)} – {formatTime(entry.end_time)}
                              </div>
                            )}
                          </div>
                        </div>
                        {/* Delete button on hover */}
                        <button
                          onClick={() => deleteEntry(entry.id)}
                          className="absolute top-1 right-1 w-8 h-8 rounded-full bg-red-500/80 text-white flex items-center justify-center opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity"
                        >
                          <X size={12} />
                        </button>
                      </div>
                    )
                  })}
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {schedule.length === 0 && (
        <div className="text-center py-12 mt-4">
          <div className="text-4xl mb-3">📅</div>
          <p className="text-zinc-400 font-medium mb-1">No classes added yet</p>
          <p className="text-zinc-600 text-sm mb-5">Add your weekly class schedule to see it on the grid</p>
          <button
            onClick={() => setShowForm(true)}
            className="bg-indigo-500 hover:bg-indigo-400 text-white px-6 py-2.5 rounded-xl font-semibold text-sm transition-colors"
          >
            + Add Your First Class
          </button>
        </div>
      )}

      </div>{/* end scheduleRef */}

      {/* Add class modal */}
      {showForm && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={() => setShowForm(false)}
          onKeyDown={e => { if (e.key === 'Escape') setShowForm(false) }}
          role="dialog"
          aria-modal="true"
          aria-label="Add Class to Schedule"
          tabIndex={-1}
          ref={el => el?.focus()}
        >
          <div
            className="rounded-2xl p-6 w-full max-w-md shadow-2xl"
            style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-black" style={{ color: 'var(--fg)' }}>Add Class to Schedule</h2>
              <button onClick={() => setShowForm(false)} aria-label="Close" className="transition-colors p-1 rounded-lg hover:bg-white/10" style={{ color: 'var(--fg-dim)' }}>
                <X size={20} />
              </button>
            </div>

            <div className="space-y-4">
              {/* Course picker */}
              <div>
                <label htmlFor="add-class-course" className="block text-xs font-semibold uppercase tracking-wide mb-1.5" style={{ color: 'var(--fg-dim)' }}>Course</label>
                <select
                  id="add-class-course"
                  value={form.course_id}
                  onChange={e => setForm(f => ({ ...f, course_id: e.target.value }))}
                  className="w-full rounded-xl px-4 py-2.5 text-base lg:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  style={{ background: 'var(--bg-input)', border: '1px solid var(--border)', color: 'var(--fg)' }}
                >
                  {courses.map(c => (
                    <option key={c.id} value={c.id}>{c.icon} {c.code ? `${c.code} — ` : ''}{c.name}</option>
                  ))}
                </select>
              </div>

              {/* Day picker */}
              <div>
                <span className="block text-xs font-semibold uppercase tracking-wide mb-1.5" style={{ color: 'var(--fg-dim)' }}>Days</span>
                <div className="flex gap-1.5 flex-wrap">
                  {DAYS.map(day => (
                    <button
                      key={day.key}
                      type="button"
                      onClick={() => toggleDay(day.key)}
                      className={`px-3 py-2.5 rounded-lg text-xs font-bold transition-all ${
                        form.days.includes(day.key)
                          ? 'bg-indigo-500 text-white'
                          : ''
                      }`}
                      style={form.days.includes(day.key) ? {} : { background: 'var(--bg-input)', border: '1px solid var(--border)', color: 'var(--fg-med)' }}
                    >
                      {day.short}
                    </button>
                  ))}
                </div>
              </div>

              {/* Time */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="add-class-start" className="block text-xs font-semibold uppercase tracking-wide mb-1.5" style={{ color: 'var(--fg-dim)' }}>Start Time</label>
                  <input
                    id="add-class-start"
                    type="time"
                    value={form.start_time}
                    onChange={e => setForm(f => ({ ...f, start_time: e.target.value }))}
                    className="w-full rounded-xl px-3 py-2.5 text-base lg:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    style={{ background: 'var(--bg-input)', border: '1px solid var(--border)', color: 'var(--fg)' }}
                  />
                </div>
                <div>
                  <label htmlFor="add-class-end" className="block text-xs font-semibold uppercase tracking-wide mb-1.5" style={{ color: 'var(--fg-dim)' }}>End Time</label>
                  <input
                    id="add-class-end"
                    type="time"
                    value={form.end_time}
                    onChange={e => setForm(f => ({ ...f, end_time: e.target.value }))}
                    className="w-full rounded-xl px-3 py-2.5 text-base lg:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    style={{ background: 'var(--bg-input)', border: '1px solid var(--border)', color: 'var(--fg)' }}
                  />
                </div>
              </div>

              {/* Room & Section */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="add-class-room" className="block text-xs font-semibold uppercase tracking-wide mb-1.5" style={{ color: 'var(--fg-dim)' }}>Room</label>
                  <input
                    id="add-class-room"
                    value={form.room}
                    onChange={e => setForm(f => ({ ...f, room: e.target.value }))}
                    placeholder="e.g. 208-C"
                    className="w-full rounded-xl px-3 py-2.5 text-base lg:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    style={{ background: 'var(--bg-input)', border: '1px solid var(--border)', color: 'var(--fg)' }}
                  />
                </div>
                <div>
                  <label htmlFor="add-class-section" className="block text-xs font-semibold uppercase tracking-wide mb-1.5" style={{ color: 'var(--fg-dim)' }}>Section</label>
                  <input
                    id="add-class-section"
                    value={form.section}
                    onChange={e => setForm(f => ({ ...f, section: e.target.value }))}
                    placeholder="e.g. Sec A"
                    className="w-full rounded-xl px-3 py-2.5 text-base lg:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    style={{ background: 'var(--bg-input)', border: '1px solid var(--border)', color: 'var(--fg)' }}
                  />
                </div>
              </div>

              {formError && (
                <div className="flex items-start gap-2 px-3 py-2.5 bg-red-500/10 border border-red-500/20 rounded-xl">
                  <AlertCircle size={14} className="text-red-400 shrink-0 mt-0.5" />
                  <p className="text-xs text-red-400 leading-snug">{formError}</p>
                </div>
              )}

              <button
                onClick={addClasses}
                disabled={saving || !form.course_id || form.days.length === 0}
                className="w-full flex items-center justify-center gap-2 bg-indigo-500 hover:bg-indigo-400 disabled:opacity-50 disabled:cursor-not-allowed text-white py-3 rounded-xl font-bold text-sm transition-colors"
              >
                {saving ? <Loader2 size={15} className="animate-spin" /> : <Plus size={15} />}
                {form.days.length === 0 ? 'Select at least one day' : `Add ${form.days.length > 1 ? `${form.days.length} classes` : 'class'} to schedule`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
