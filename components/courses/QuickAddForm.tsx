'use client'

import { useState } from 'react'
import { Plus, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { toast } from 'sonner'

interface QuickAddFormProps {
  courseId: string
  type: 'assignment' | 'exam'
  onSuccess: () => void
}

export default function QuickAddForm({ courseId, type, onSuccess }: QuickAddFormProps) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [title, setTitle] = useState('')
  const [date, setDate] = useState('')
  const [hours, setHours] = useState('2')
  const [importance, setImportance] = useState('medium')
  const [weight, setWeight] = useState('20')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!title || !date) { toast.error('Title and date are required'); return }
    setLoading(true)
    try {
      const body = type === 'assignment'
        ? { course_id: courseId, title, due_date: date, estimated_hours: parseFloat(hours), importance, status: 'not_started' }
        : { course_id: courseId, title, exam_date: date, preparation_hours: parseFloat(hours), weight: parseInt(weight), status: 'upcoming' }

      const res = await fetch(`/api/${type === 'assignment' ? 'assignments' : 'exams'}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (!res.ok) throw new Error('Failed')
      toast.success(`${type === 'assignment' ? 'Assignment' : 'Exam'} added!`)
      setTitle(''); setDate(''); setHours('2'); setImportance('medium'); setWeight('20')
      setOpen(false)
      onSuccess()
    } catch {
      toast.error(`Failed to add ${type}`)
    } finally {
      setLoading(false)
    }
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-1.5 text-xs font-medium py-2 px-1 transition-colors"
        style={{ color: 'var(--accent)' }}
      >
        <Plus size={14} />
        Add {type === 'assignment' ? 'Assignment' : 'Exam'}
      </button>
    )
  }

  return (
    <form
      onSubmit={handleSubmit}
      onKeyDown={e => { if (e.key === 'Escape') setOpen(false) }}
      className="rounded-xl p-4 space-y-3 w-full"
      style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}
    >
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--fg-dim)' }}>
          Add {type === 'assignment' ? 'Assignment' : 'Exam'}
        </span>
        <button type="button" onClick={() => setOpen(false)} style={{ color: 'var(--fg-faint)' }} className="hover:opacity-80">
          <X size={14} />
        </button>
      </div>
      <Input value={title} onChange={e => setTitle(e.target.value)} placeholder={type === 'assignment' ? 'Assignment title' : 'Exam title'} required aria-label={type === 'assignment' ? 'Assignment title' : 'Exam title'} />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label htmlFor={`qa-${type}-date`} className="block text-xs mb-1" style={{ color: 'var(--fg-faint)' }}>{type === 'assignment' ? 'Due date' : 'Exam date'}</label>
          <Input id={`qa-${type}-date`} type="date" value={date} onChange={e => setDate(e.target.value)} required min={new Date().toLocaleDateString('en-CA')} />
        </div>
        <div>
          <label htmlFor={`qa-${type}-hours`} className="block text-xs mb-1" style={{ color: 'var(--fg-faint)' }}>Estimated hours</label>
          <Input id={`qa-${type}-hours`} type="number" value={hours} onChange={e => setHours(e.target.value)} min="0.5" max="50" step="0.5" />
        </div>
      </div>
      {type === 'assignment' ? (
        <div>
          <label htmlFor="qa-importance" className="block text-xs mb-1" style={{ color: 'var(--fg-faint)' }}>Importance</label>
          <select id="qa-importance" value={importance} onChange={e => setImportance(e.target.value)}
            className="w-full rounded-lg px-3 py-2 text-base lg:text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
            style={{ background: 'var(--bg-input)', border: '1px solid var(--border)', color: 'var(--fg)' }}>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="critical">Critical</option>
          </select>
        </div>
      ) : (
        <div>
          <label htmlFor="qa-weight" className="block text-xs mb-1" style={{ color: 'var(--fg-faint)' }}>Weight (% of grade)</label>
          <Input id="qa-weight" type="number" value={weight} onChange={e => setWeight(e.target.value)} min="1" max="100" />
        </div>
      )}
      <div className="flex gap-2 pt-1">
        <Button type="submit" disabled={loading} size="sm" className="flex-1">
          {loading ? 'Adding...' : `Add ${type === 'assignment' ? 'Assignment' : 'Exam'}`}
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={() => setOpen(false)}>Cancel</Button>
      </div>
    </form>
  )
}
