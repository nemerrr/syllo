import { Card, CardHeader, CardContent, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import Link from 'next/link'
import { BookOpen } from 'lucide-react'

interface Course {
  id: string
  name: string
  icon: string
  color: string
  weekly_hours: number
  difficulty: string
}

export default function CourseProgress({ courses }: { courses: Course[] }) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Your Courses</CardTitle>
          <Link href="/courses"><Button variant="ghost" size="sm">View all</Button></Link>
        </div>
      </CardHeader>
      <CardContent>
        {courses.length === 0 ? (
          <div className="text-center py-6">
            <BookOpen size={28} className="text-zinc-600 mx-auto mb-2" />
            <p className="text-zinc-500 text-sm">No courses yet</p>
            <Link href="/courses"><Button variant="ghost" size="sm" className="mt-2">Add a course</Button></Link>
          </div>
        ) : (
          <div className="space-y-3">
            {courses.map(c => (
              <Link key={c.id} href={`/courses/${c.id}`}>
                <div className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-zinc-800/50 transition-colors cursor-pointer">
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center text-sm" style={{ backgroundColor: c.color + '20', border: `1px solid ${c.color}40` }}>
                    {c.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-zinc-200 truncate">{c.name}</div>
                    <div className="text-xs text-zinc-500">{c.weekly_hours}h/week</div>
                  </div>
                  <Badge variant={c.difficulty === 'hard' ? 'danger' : c.difficulty === 'medium' ? 'warning' : 'success'}>
                    {c.difficulty}
                  </Badge>
                </div>
              </Link>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
