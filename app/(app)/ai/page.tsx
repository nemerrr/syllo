import { createServerSupabaseClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import ChatInterface from '@/components/ai/ChatInterface'
import PanicMode from '@/components/ai/PanicMode'
import { Brain, AlertCircle } from 'lucide-react'

export default async function AIPage() {
  const supabase = createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: courses } = await supabase
    .from('courses')
    .select('id, name, color, code')
    .eq('user_id', user.id)
    .eq('is_active', true)

  const hasApiKey = !!process.env.ANTHROPIC_API_KEY

  if (!hasApiKey) {
    return (
      <div className="flex h-[calc(100vh-4rem)] lg:h-screen items-center justify-center p-6">
        <div className="max-w-md w-full text-center">
          <div className="w-16 h-16 bg-amber-500/10 border border-amber-500/20 rounded-2xl flex items-center justify-center mx-auto mb-5">
            <AlertCircle size={28} className="text-amber-400" />
          </div>
          <h2 className="text-xl font-bold text-zinc-100 mb-2">AI not configured yet</h2>
          <p className="text-zinc-400 text-sm leading-relaxed mb-6">
            To enable the AI Tutor, Panic Mode, and smart recommendations, you need to add your Anthropic API key to Vercel.
          </p>
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 text-left text-sm space-y-2 mb-6">
            <div className="text-zinc-400 font-medium mb-3">How to fix this:</div>
            <div className="flex gap-2 text-zinc-500">
              <span className="text-indigo-400 font-bold shrink-0">1.</span>
              <span>Go to <span className="text-indigo-400">vercel.com</span> → your project → <strong className="text-zinc-300">Environment Variables</strong></span>
            </div>
            <div className="flex gap-2 text-zinc-500">
              <span className="text-indigo-400 font-bold shrink-0">2.</span>
              <span>Add: <code className="text-indigo-300 bg-zinc-800 px-1 rounded">ANTHROPIC_API_KEY</code> = your key from <span className="text-indigo-400">console.anthropic.com</span></span>
            </div>
            <div className="flex gap-2 text-zinc-500">
              <span className="text-indigo-400 font-bold shrink-0">3.</span>
              <span>Click <strong className="text-zinc-300">Redeploy</strong> to apply the changes</span>
            </div>
          </div>
          <div className="text-xs text-zinc-600">All other features (courses, planner, calendar) work without AI.</div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-[calc(100vh-4rem)] lg:h-screen bg-zinc-950">
      {/* Left sidebar */}
      <div className="w-56 border-r border-zinc-800/50 flex-col bg-zinc-950 hidden sm:flex">
        <div className="p-4 border-b border-zinc-800/50">
          <div className="flex items-center gap-2">
            <Brain size={16} className="text-indigo-400" />
            <div className="text-sm font-semibold text-zinc-100">AI Tutor</div>
          </div>
          <div className="text-xs text-zinc-500 mt-0.5">Powered by Claude</div>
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
              <div className="px-3 py-2 text-xs text-zinc-600">Add courses to focus AI on your materials</div>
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
        <ChatInterface courses={courses || []} />
      </div>
    </div>
  )
}
