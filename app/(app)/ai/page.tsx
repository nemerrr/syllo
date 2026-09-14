import { createServerSupabaseClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import ChatInterface from '@/components/ai/ChatInterface'
import PanicMode from '@/components/ai/PanicMode'

export default async function AIPage() {
  const supabase = createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: courses } = await supabase
    .from('courses')
    .select('id, name, color, code')
    .eq('user_id', user.id)
    .eq('is_active', true)

  return (
    <div className="flex h-screen bg-zinc-950">
      {/* Left sidebar */}
      <div className="w-64 border-r border-zinc-800/50 flex flex-col bg-zinc-950">
        <div className="p-4 border-b border-zinc-800/50">
          <div className="text-sm font-semibold text-zinc-100 mb-0.5">AI Tutor</div>
          <div className="text-xs text-zinc-500">Powered by Claude</div>
        </div>

        <div className="flex-1 p-3 overflow-y-auto">
          <div className="text-xs font-medium text-zinc-600 uppercase tracking-wider mb-2 px-2">Courses</div>
          <div className="space-y-0.5">
            {(courses || []).map(course => (
              <div key={course.id} className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200 cursor-pointer transition-colors">
                <div className="w-2 h-2 rounded-full shrink-0" style={{ background: course.color || '#6366f1' }} />
                <span className="truncate">{course.name}</span>
              </div>
            ))}
            {(courses || []).length === 0 && (
              <div className="px-3 py-2 text-xs text-zinc-600">No courses yet</div>
            )}
          </div>
        </div>

        {/* Panic mode button in sidebar */}
        <div className="p-3 border-t border-zinc-800/50">
          <PanicMode compact />
        </div>
      </div>

      {/* Main chat area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="flex-1 overflow-hidden">
          <ChatInterface courses={courses || []} />
        </div>
      </div>
    </div>
  )
}
