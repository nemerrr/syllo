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
    .select('id, name, color')
    .eq('user_id', user.id)
    .eq('is_active', true)

  return (
    <div className="flex flex-col h-screen">
      <div className="px-6 py-5 border-b border-zinc-800/50">
        <h1 className="text-xl font-bold text-zinc-100">AI Tutor</h1>
        <p className="text-zinc-500 text-sm mt-0.5">Ask questions grounded in your course materials</p>
      </div>

      <div className="flex-1 overflow-hidden">
        <ChatInterface courses={courses || []} />
      </div>

      <PanicMode />
    </div>
  )
}
