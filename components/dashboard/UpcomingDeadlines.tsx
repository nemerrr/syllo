import { Card, CardHeader, CardContent, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { CheckCircle2 } from 'lucide-react'
import { formatDate, daysUntil } from '@/lib/utils'

interface DeadlineItem {
  id: string
  title: string
  type: 'assignment' | 'exam'
  date: string
  course: string
  color: string
  importance: string
}

export default function UpcomingDeadlines({ items }: { items: DeadlineItem[] }) {
  return (
    <Card>
      <CardHeader><CardTitle>Upcoming Deadlines</CardTitle></CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <div className="text-center py-8">
            <CheckCircle2 size={32} className="text-emerald-400 mx-auto mb-2" />
            <p className="text-zinc-400 text-sm">All clear! No upcoming deadlines.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {items.map(item => {
              const days = daysUntil(item.date)
              return (
                <div key={item.id} className="flex items-center gap-3 p-3 rounded-lg hover:bg-zinc-800/50 transition-colors">
                  <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: item.color }} />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-zinc-200 truncate">{item.title}</div>
                    <div className="text-xs text-zinc-500">{item.course} · {formatDate(item.date)}</div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <Badge variant={item.type === 'exam' ? 'danger' : 'default'}>{item.type}</Badge>
                    <span className={`text-xs font-medium ${days <= 2 ? 'text-red-400' : days <= 5 ? 'text-amber-400' : 'text-zinc-400'}`}>
                      {days <= 0 ? 'Overdue' : days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : `${days}d`}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
