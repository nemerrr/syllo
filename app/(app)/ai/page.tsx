import { createServerSupabaseClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import ChatInterface from '@/components/ai/ChatInterface'
import PanicMode from '@/components/ai/PanicMode'
import { Brain, AlertCircle } from 'lucide-react'

export default async function AIPage() {
  const supabase = createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const [{ data: courses }, { data: conversations }] = await Promise.all([
    supabase
      .from('courses')
      .select('id, name, color, code')
      .eq('user_id', user.id)
      .eq('is_active', true),
    supabase
      .from('ai_conversations')
      .select('id, title, course_id, created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(30),
  ])

  const hasApiKey = !!process.env.OPENAI_API_KEY

  if (!hasApiKey) {
    return (
      <div className="flex items-center justify-center p-6 ai-chat-mobile">
        <div className="max-w-md w-full text-center">
          <div className="w-16 h-16 bg-amber-500/10 border border-amber-500/20 rounded-2xl flex items-center justify-center mx-auto mb-5">
            <AlertCircle size={28} className="text-amber-400" />
          </div>
          <h1 className="text-xl font-bold text-zinc-100 mb-2">AI not configured yet</h1>
          <p className="text-zinc-400 text-sm leading-relaxed">
            Add your <strong className="text-zinc-200">OPENAI_API_KEY</strong> to Vercel environment variables to enable AI features.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex bg-zinc-950 ai-chat-mobile" suppressHydrationWarning>
      <h1 className="sr-only">AI Tutor</h1>
      {/* Left sidebar — desktop only */}
      <div className="w-56 border-r border-zinc-800/50 flex-col bg-zinc-950 hidden lg:flex">
        <div className="p-4 border-b border-zinc-800/50">
          <div className="flex items-center gap-2">
            <Brain size={16} className="text-indigo-400" />
            <div className="text-sm font-semibold text-zinc-100">AI Tutor</div>
          </div>
          <div className="text-xs text-zinc-500 mt-0.5">Powered by OpenAI</div>
        </div>

        <div className="flex-1 p-3 overflow-y-auto">
          {/* Recent chats */}
          {(conversations || []).length > 0 && (
            <>
              <div className="text-xs font-medium text-zinc-600 uppercase tracking-wider mb-2 px-2">Recent Chats</div>
              <div className="space-y-0.5 mb-4">
                {(conversations || []).slice(0, 15).map(conv => (
                  <div key={conv.id} className="px-3 py-2 rounded-lg text-xs text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200 cursor-pointer transition-colors truncate" title={conv.title}>
                    {conv.title}
                  </div>
                ))}
              </div>
            </>
          )}

          <div className="text-xs font-medium text-zinc-600 uppercase tracking-wider mb-2 px-2">Courses</div>
          <div className="space-y-0.5">
            {(courses || []).map(course => (
              <div key={course.id} className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200 cursor-pointer transition-colors">
                <div className="w-2 h-2 rounded-full shrink-0" style={{ background: course.color || '#6366f1' }} />
                <span className="truncate">{course.name}</span>
              </div>
            ))}
            {(courses || []).length === 0 && (
              <div className="px-3 py-2 text-xs text-zinc-600">Add courses to focus AI on your materials</div>
            )}
          </div>
        </div>

        <div className="p-3 border-t border-zinc-800/50">
          <PanicMode compact />
        </div>
      </div>

      {/* Main chat area */}
      <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
        <ChatInterface courses={courses || []} conversations={conversations || []} />
      </div>
    </div>
  )
}
