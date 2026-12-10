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
        className="flex items-center gap-1.5 text-xs text-indigo-400 hover:text-indigo-300 transition-colors font-medium py-2 px-1"
      >
        <Plus size={14} />
        Add {type === 'assignment' ? 'Assignment' : 'Exam'}
      </button>
    )
  }

  return (
    <form onSubmit={handleSubmit} onKeyDown={e => { if (e.key === 'Escape') setOpen(false) }} className="bg-zinc-800/50 border border-zinc-700 rounded-xl p-3 sm:p-4 space-y-3">
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs font-semibold text-zinc-300 uppercase tracking-wide">Add {type === 'assignment' ? 'Assignment' : 'Exam'}</span>
        <button type="button" onClick={() => setOpen(false)} className="text-zinc-500 hover:text-zinc-300">
          <X size={14} />
        </button>
      </div>
      <Input value={title} onChange={e => setTitle(e.target.value)} placeholder={type === 'assignment' ? 'Assignment title' : 'Exam title'} required />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <div>
          <label className="block text-xs text-zinc-500 mb-1">{type === 'assignment' ? 'Due date' : 'Exam date'}</label>
          <Input type="date" value={date} onChange={e => setDate(e.target.value)} required min={new Date().toLocaleDateString('en-CA')} />
        </div>
        <div>
          <label className="block text-xs text-zinc-500 mb-1">Estimated hours</label>
          <Input type="number" value={hours} onChange={e => setHours(e.target.value)} min="0.5" max="50" step="0.5" />
        </div>
      </div>
      {type === 'assignment' ? (
        <div>
          <label className="block text-xs text-zinc-500 mb-1">Importance</label>
          <select value={importance} onChange={e => setImportance(e.target.value)}
            className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-base lg:text-sm text-zinc-100 focus:outline-none focus:ring-1 focus:ring-indigo-500">
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="critical">Critical</option>
          </select>
        </div>
      ) : (
        <div>
          <label className="block text-xs text-zinc-500 mb-1">Weight (% of grade)</label>
          <Input type="number" value={weight} onChange={e => setWeight(e.target.value)} min="1" max="100" />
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
