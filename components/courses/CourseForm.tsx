'use client'

import { useState, useEffect } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { toast } from 'sonner'
import { COURSE_COLORS, COURSE_ICONS } from '@/lib/constants'

interface EditableCourse {
  id: string
  name: string
  code?: string
  professor?: string
  color: string
  icon: string
  difficulty: string
  weekly_hours: number
  credits?: number
  target_grade?: string
}

interface CourseFormProps {
  open: boolean
  onClose: () => void
  onSuccess: () => void
  userId: string
  editCourse?: EditableCourse
}

const DEFAULT_FORM = {
  name: '',
  code: '',
  professor: '',
  credits: 3,
  color: COURSE_COLORS[0],
  icon: COURSE_ICONS[0],
  difficulty: 'medium',
  weekly_hours: 6,
  target_grade: 'A',
}

export default function CourseForm({ open, onClose, onSuccess, userId, editCourse }: CourseFormProps) {
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState(DEFAULT_FORM)
  const isEdit = !!editCourse

  // Populate form when editing
  useEffect(() => {
    if (editCourse && open) {
      setForm({
        name: editCourse.name || '',
        code: editCourse.code || '',
        professor: editCourse.professor || '',
        credits: editCourse.credits || 3,
        color: editCourse.color || COURSE_COLORS[0],
        icon: editCourse.icon || COURSE_ICONS[0],
        difficulty: editCourse.difficulty || 'medium',
        weekly_hours: editCourse.weekly_hours || 6,
        target_grade: editCourse.target_grade || 'A',
      })
    } else if (!editCourse && open) {
      setForm(DEFAULT_FORM)
    }
  }, [editCourse, open])

  function update(field: string, value: string | number) {
    setForm(prev => ({ ...prev, [field]: value }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    try {
      const url = isEdit ? `/api/courses/${editCourse!.id}` : '/api/courses'
      const method = isEdit ? 'PUT' : 'POST'
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(isEdit ? form : { ...form, user_id: userId }),
      })
      if (!res.ok) throw new Error(isEdit ? 'Failed to update course' : 'Failed to create course')
      toast.success(isEdit ? 'Course updated!' : 'Course created!')
      onSuccess()
      onClose()
      if (!isEdit) setForm(DEFAULT_FORM)
    } catch {
      toast.error(isEdit ? 'Failed to update course' : 'Failed to create course')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit Course' : 'Add New Course'}</DialogTitle>
          <DialogDescription>{isEdit ? 'Update your course details' : 'Fill in your course details'}</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Course Name *</label>
              <Input value={form.name} onChange={e => update('name', e.target.value)} placeholder="Introduction to Biology" required />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Code</label>
              <Input value={form.code} onChange={e => update('code', e.target.value)} placeholder="BIO101" />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Credits</label>
              <Input type="number" value={form.credits} onChange={e => update('credits', parseInt(e.target.value))} min={1} max={6} />
            </div>
            <div className="col-span-2">
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Professor</label>
              <Input value={form.professor} onChange={e => update('professor', e.target.value)} placeholder="Dr. Smith" />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Difficulty</label>
              <select
                value={form.difficulty}
                onChange={e => update('difficulty', e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-base lg:text-sm text-zinc-100 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              >
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Hours/week</label>
              <Input type="number" value={form.weekly_hours} onChange={e => update('weekly_hours', parseInt(e.target.value))} min={1} max={30} />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Target grade</label>
              <select
                value={form.target_grade}
                onChange={e => update('target_grade', e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-base lg:text-sm text-zinc-100 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              >
                {['A+', 'A', 'A-', 'B+', 'B', 'B-', 'C+', 'C'].map(g => <option key={g}>{g}</option>)}
              </select>
            </div>
          </div>

          {/* Color picker */}
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-2">Color</label>
            <div className="flex gap-2 flex-wrap">
              {COURSE_COLORS.map(color => (
                <button
                  key={color}
                  type="button"
                  onClick={() => update('color', color)}
                  className={`w-9 h-9 rounded-full transition-transform ${form.color === color ? 'scale-110 ring-2 ring-white ring-offset-2 ring-offset-zinc-900' : 'hover:scale-110'}`}
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
          </div>

          {/* Icon picker */}
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-2">Icon</label>
            <div className="flex gap-2 flex-wrap">
              {COURSE_ICONS.map(icon => (
                <button
                  key={icon}
                  type="button"
                  onClick={() => update('icon', icon)}
                  className={`w-11 h-11 rounded-lg text-xl flex items-center justify-center transition-all ${form.icon === icon ? 'bg-zinc-700 ring-1 ring-indigo-500' : 'bg-zinc-800 hover:bg-zinc-700'}`}
                >
                  {icon}
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <Button type="button" variant="outline" onClick={onClose} className="flex-1">Cancel</Button>
            <Button type="submit" className="flex-1" disabled={loading}>
              {loading ? (isEdit ? 'Saving...' : 'Creating...') : (isEdit ? 'Save Changes' : 'Create Course')}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
