import { Card, CardHeader, CardContent, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { CalendarDays } from 'lucide-react'
import Link from 'next/link'

interface Session {
  id: string
  title: string
  scheduled_start: string
  scheduled_end: string
  courses?: { name: string; color: string }
}

export default function TodaySchedule({ sessions }: { sessions: Session[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Today&apos;s Schedule</CardTitle>
      </CardHeader>
      <CardContent>
        {sessions.length === 0 ? (
          <div className="text-center py-6">
            <CalendarDays size={28} className="text-zinc-600 mx-auto mb-2" />
            <p className="text-zinc-500 text-sm">No sessions planned</p>
            <Link href="/planner"><Button variant="ghost" size="sm" className="mt-2">Plan your day</Button></Link>
          </div>
        ) : (
          <div className="space-y-2">
            {sessions.map(s => {
              const start = new Date(s.scheduled_start)
              const end = new Date(s.scheduled_end)
              return (
                <div key={s.id} className="flex items-start gap-3 p-2.5 rounded-lg bg-zinc-800/30">
                  <div className="w-1.5 h-full min-h-[40px] rounded-full" style={{ backgroundColor: (s.courses as { color: string } | undefined)?.color || '#6366f1' }} />
                  <div>
                    <div className="text-sm font-medium text-zinc-200">{s.title}</div>
                    <div className="text-xs text-zinc-500">
                      {start.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })} — {end.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                    </div>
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
