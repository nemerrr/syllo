'use client'

import Link from 'next/link'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { CalendarDays, Clock, BookOpen } from 'lucide-react'
import { daysUntil, formatDate } from '@/lib/utils'

interface CourseCardProps {
  course: {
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
    exam_dates?: Array<{ title: string; date: string; weight: number }>
  }
  documentCount?: number
  assignmentCount?: number
}

export default function CourseCard({ course, documentCount = 0, assignmentCount = 0 }: CourseCardProps) {
  const nextExam = [...(course.exam_dates || [])].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .find(e => daysUntil(e.date) > 0)

  return (
    <Link href={`/courses/${course.id}`}>
      <Card className="hover:border-zinc-700 transition-all duration-200 cursor-pointer group overflow-hidden">
        {/* Color accent bar */}
        <div className="h-1 w-full" style={{ backgroundColor: course.color }} />

        <div className="p-5">
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-3">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center text-xl flex-shrink-0"
                style={{ backgroundColor: course.color + '20', border: `1px solid ${course.color}40` }}
              >
                {course.icon}
              </div>
              <div>
                <h3 className="font-semibold text-zinc-100 group-hover:text-white transition-colors leading-tight">
                  {course.name}
                </h3>
                {course.code && (
                  <span className="text-xs text-zinc-500">{course.code}</span>
                )}
              </div>
            </div>
            <Badge variant={course.difficulty === 'hard' ? 'danger' : course.difficulty === 'medium' ? 'warning' : 'success'}>
              {course.difficulty}
            </Badge>
          </div>

          {course.professor && (
            <p className="text-xs text-zinc-500 mb-4 truncate">Prof. {course.professor}</p>
          )}

          <div className="grid grid-cols-3 gap-2 mb-4">
            <div className="text-center p-2 bg-zinc-800/50 rounded-lg">
              <div className="text-sm font-bold text-zinc-200">{course.credits || 3}</div>
              <div className="text-[10px] text-zinc-500">Credits</div>
            </div>
            <div className="text-center p-2 bg-zinc-800/50 rounded-lg">
              <div className="text-sm font-bold text-zinc-200">{course.weekly_hours}h</div>
              <div className="text-[10px] text-zinc-500">Per week</div>
            </div>
            <div className="text-center p-2 bg-zinc-800/50 rounded-lg">
              <div className="text-sm font-bold text-zinc-200">{course.target_grade || 'A'}</div>
              <div className="text-[10px] text-zinc-500">Target</div>
            </div>
          </div>

          {nextExam && (
            <div className="flex items-center gap-2 p-2.5 bg-red-500/5 border border-red-500/20 rounded-lg mb-3">
              <CalendarDays size={13} className="text-red-400 flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="text-xs font-medium text-red-300 truncate">{nextExam.title}</div>
                <div className="text-[10px] text-red-400/70">{formatDate(nextExam.date)} · {daysUntil(nextExam.date)}d away</div>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between text-xs text-zinc-500">
            <div className="flex items-center gap-1">
              <BookOpen size={11} />
              <span>{documentCount} docs</span>
            </div>
            <div className="flex items-center gap-1">
              <Clock size={11} />
              <span>{assignmentCount} tasks</span>
            </div>
          </div>
        </div>
      </Card>
    </Link>
  )
}
