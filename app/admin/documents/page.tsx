import { createServiceClient } from '@/lib/supabase/server'
import { FileText, CheckCircle2, Clock, AlertCircle } from 'lucide-react'
import { formatDate } from '@/lib/utils'

export const dynamic = 'force-dynamic'

export default async function AdminDocumentsPage() {
  const supabase = createServiceClient()

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let documents: any[] | null = null
  try {
    const res = await supabase
      .from('documents')
      .select('*, courses(name)')
      .order('created_at', { ascending: false })
      .limit(100)
    documents = res.data
  } catch { /* query failed — show empty state */ }

  const statusIcon = (status: string) => {
    if (status === 'ready') return <CheckCircle2 size={14} className="text-emerald-400" />
    if (status === 'processing') return <Clock size={14} className="text-amber-400" />
    return <AlertCircle size={14} className="text-red-400" />
  }

  const formatBytes = (bytes: number) => {
    if (!bytes) return '—'
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-zinc-100 mb-6 pt-12 md:pt-0">Documents</h1>
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
        <table className="w-full min-w-[600px]">
          <thead>
            <tr className="border-b border-zinc-800">
              <th className="text-left px-4 sm:px-6 py-3 text-xs text-zinc-500 font-medium uppercase tracking-wider">File</th>
              <th className="text-left px-4 sm:px-6 py-3 text-xs text-zinc-500 font-medium uppercase tracking-wider">Course</th>
              <th className="text-left px-4 sm:px-6 py-3 text-xs text-zinc-500 font-medium uppercase tracking-wider hidden sm:table-cell">Size</th>
              <th className="text-left px-4 sm:px-6 py-3 text-xs text-zinc-500 font-medium uppercase tracking-wider">Status</th>
              <th className="text-left px-4 sm:px-6 py-3 text-xs text-zinc-500 font-medium uppercase tracking-wider hidden sm:table-cell">Uploaded</th>
            </tr>
          </thead>
          <tbody>
            {(documents || []).map((doc: {
              id: string
              name: string
              file_size: number | null
              status: string
              created_at: string
              courses: { name: string } | null
            }) => (
              <tr key={doc.id} className="border-b border-zinc-800/50 hover:bg-zinc-800/30 transition-colors">
                <td className="px-4 sm:px-6 py-4">
                  <div className="flex items-center gap-2">
                    <FileText size={14} className="text-zinc-500 shrink-0" />
                    <span className="text-sm text-zinc-200 truncate max-w-[200px]">{doc.name}</span>
                  </div>
                </td>
                <td className="px-4 sm:px-6 py-4 text-sm text-zinc-400">{doc.courses?.name || '—'}</td>
                <td className="px-4 sm:px-6 py-4 text-sm text-zinc-500 hidden sm:table-cell">{formatBytes(doc.file_size || 0)}</td>
                <td className="px-4 sm:px-6 py-4">
                  <div className="flex items-center gap-1.5">
                    {statusIcon(doc.status)}
                    <span className="text-xs text-zinc-400 capitalize">{doc.status}</span>
                  </div>
                </td>
                <td className="px-4 sm:px-6 py-4 text-sm text-zinc-500 hidden sm:table-cell">{formatDate(doc.created_at)}</td>
              </tr>
            ))}
            {(documents?.length || 0) === 0 && (
              <tr><td colSpan={5} className="px-4 sm:px-6 py-8 text-center text-zinc-600 text-sm">No documents uploaded yet</td></tr>
            )}
          </tbody>
        </table>
        </div>
      </div>
    </div>
  )
}
