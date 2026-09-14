import { createServiceClient } from '@/lib/supabase/server'

export default async function AdminUsersPage() {
  const supabase = createServiceClient()

  const { data: users } = await supabase
    .from('student_profiles')
    .select('*')
    .order('created_at', { ascending: false })

  return (
    <div>
      <h1 className="text-2xl font-bold text-zinc-100 mb-6">Students</h1>
      <div className="grid gap-4">
        {(users || []).map((u: {
          id: string
          full_name: string | null
          university: string | null
          major: string | null
          year: number | null
          semester: string | null
          created_at: string
        }) => (
          <div key={u.id} className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
            <div className="flex items-start justify-between">
              <div>
                <div className="font-semibold text-zinc-100">{u.full_name || 'No name'}</div>
                <div className="text-sm text-zinc-400 mt-0.5">{u.university} — {u.major}</div>
                <div className="text-xs text-zinc-600 mt-1">Year {u.year} · {u.semester}</div>
              </div>
              <div className="text-xs text-zinc-600">{new Date(u.created_at).toLocaleDateString()}</div>
            </div>
          </div>
        ))}
        {(users?.length || 0) === 0 && (
          <div className="text-center py-16 text-zinc-600">No students registered yet</div>
        )}
      </div>
    </div>
  )
}
