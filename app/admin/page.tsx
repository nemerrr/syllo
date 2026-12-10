import { createServiceClient } from '@/lib/supabase/server'
import { Users, BookOpen, FileText, Brain } from 'lucide-react'
import { formatDate } from '@/lib/utils'

export const dynamic = 'force-dynamic'

export default async function AdminPage() {
  const supabase = createServiceClient()

  const [usersRes, coursesRes, docsRes, messagesRes] = await Promise.all([
    supabase.from('student_profiles').select('id, full_name, university, major, created_at'),
    supabase.from('courses').select('id, name').eq('is_active', true),
    supabase.from('documents').select('id, status'),
    supabase.from('ai_messages').select('id, created_at').eq('role', 'user'),
  ]).catch(() => [{ data: null }, { data: null }, { data: null }, { data: null }] as const)

  const stats = [
    { label: 'Total Students', value: usersRes.data?.length || 0, icon: Users, color: 'text-indigo-400' },
    { label: 'Active Courses', value: coursesRes.data?.length || 0, icon: BookOpen, color: 'text-emerald-400' },
    { label: 'Documents Uploaded', value: docsRes.data?.length || 0, icon: FileText, color: 'text-amber-400' },
    { label: 'AI Messages', value: messagesRes.data?.length || 0, icon: Brain, color: 'text-purple-400' },
  ]

  return (
    <div>
      <div className="mb-8 pt-12 md:pt-0">
        <h1 className="text-2xl font-bold text-zinc-100">Admin Dashboard</h1>
        <p className="text-zinc-500 text-sm mt-1">Syllo platform overview</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 mb-8">
        {stats.map(stat => (
          <div key={stat.label} className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 sm:p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[10px] sm:text-xs text-zinc-500 font-medium uppercase tracking-wider">{stat.label}</span>
              <stat.icon size={16} className={stat.color} />
            </div>
            <div className="text-2xl sm:text-3xl font-bold text-zinc-100">{stat.value}</div>
          </div>
        ))}
      </div>

      <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
        <div className="px-4 sm:px-6 py-4 border-b border-zinc-800">
          <h2 className="text-sm font-semibold text-zinc-100">Registered Students</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[500px]">
            <thead>
              <tr className="border-b border-zinc-800">
                <th className="text-left px-4 sm:px-6 py-3 text-xs text-zinc-500 font-medium uppercase tracking-wider">Name</th>
                <th className="text-left px-4 sm:px-6 py-3 text-xs text-zinc-500 font-medium uppercase tracking-wider">University</th>
                <th className="text-left px-4 sm:px-6 py-3 text-xs text-zinc-500 font-medium uppercase tracking-wider hidden sm:table-cell">Major</th>
                <th className="text-left px-4 sm:px-6 py-3 text-xs text-zinc-500 font-medium uppercase tracking-wider">Joined</th>
              </tr>
            </thead>
            <tbody>
              {(usersRes.data || []).map((u: { id: string; full_name: string | null; university: string | null; major: string | null; created_at: string }) => (
                <tr key={u.id} className="border-b border-zinc-800/50 hover:bg-zinc-800/30 transition-colors">
                  <td className="px-4 sm:px-6 py-4 text-sm text-zinc-200">{u.full_name || '—'}</td>
                  <td className="px-4 sm:px-6 py-4 text-sm text-zinc-400">{u.university || '—'}</td>
                  <td className="px-4 sm:px-6 py-4 text-sm text-zinc-400 hidden sm:table-cell">{u.major || '—'}</td>
                  <td className="px-4 sm:px-6 py-4 text-sm text-zinc-500">{formatDate(u.created_at)}</td>
                </tr>
              ))}
              {(usersRes.data?.length || 0) === 0 && (
                <tr><td colSpan={4} className="px-4 sm:px-6 py-8 text-center text-zinc-600 text-sm">No students yet</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
