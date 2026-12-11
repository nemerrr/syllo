'use client'

import { useState } from 'react'
import { FileText, Trash2, CheckCircle, Loader2, AlertCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { formatTimestamp } from '@/lib/utils'
import { toast } from 'sonner'
import ConfirmDialog from '@/components/ui/confirm-dialog'

interface Doc {
  id: string
  name: string
  file_type: string
  file_size: number
  status: string
  page_count: number
  summary: string | null
  created_at: string
}

interface DocumentListProps {
  documents: Doc[]
  onDelete: (id: string) => void
}

function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes}B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)}KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)}MB`
}

function StatusIcon({ status }: { status: string }) {
  if (status === 'ready') return <CheckCircle size={14} className="text-emerald-400" />
  if (status === 'processing' || status === 'uploading') return <Loader2 size={14} className="text-indigo-400 animate-spin" />
  return <AlertCircle size={14} className="text-red-400" />
}

export default function DocumentList({ documents, onDelete }: DocumentListProps) {
  const [confirmDoc, setConfirmDoc] = useState<Doc | null>(null)
  const [deleteLoading, setDeleteLoading] = useState(false)

  if (documents.length === 0) {
    return (
      <div className="text-center py-10">
        <FileText size={32} className="text-zinc-700 mx-auto mb-2" />
        <p className="text-zinc-500 text-sm">No documents yet. Upload your lecture notes, slides, or textbooks.</p>
      </div>
    )
  }

  async function handleDelete(doc: Doc) {
    setDeleteLoading(true)
    try {
      const res = await fetch(`/api/documents/upload?id=${doc.id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error()
      onDelete(doc.id)
      toast.success('Document deleted')
    } catch {
      toast.error('Failed to delete document')
    }
    setDeleteLoading(false)
    setConfirmDoc(null)
  }

  return (
    <div className="space-y-2">
      {documents.map(doc => (
        <div key={doc.id} className="flex items-start gap-3 p-3.5 bg-zinc-800/30 border border-zinc-800 rounded-xl hover:border-zinc-700 transition-colors">
          <div className="w-8 h-8 bg-zinc-800 rounded-lg flex items-center justify-center flex-shrink-0">
            <FileText size={15} className="text-zinc-400" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-0.5">
              <span className="text-sm font-medium text-zinc-200 truncate">{doc.name}</span>
              <StatusIcon status={doc.status} />
            </div>
            <div className="flex items-center gap-2 text-xs text-zinc-500">
              <span>{doc.file_type.split('/')[1]?.toUpperCase() || doc.file_type}</span>
              <span>·</span>
              <span>{formatFileSize(doc.file_size)}</span>
              {doc.page_count > 0 && <><span>·</span><span>{doc.page_count}p</span></>}
              <span>·</span>
              <span>{formatTimestamp(doc.created_at)}</span>
            </div>
            {doc.summary && (
              <p className="text-xs text-zinc-500 mt-1.5 line-clamp-2">{doc.summary}</p>
            )}
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <Badge variant={doc.status === 'ready' ? 'success' : doc.status === 'error' ? 'danger' : 'info'}>
              {doc.status}
            </Badge>
            <Button variant="ghost" size="sm" onClick={() => setConfirmDoc(doc)} className="text-zinc-600 hover:text-red-400" aria-label={`Delete ${doc.name}`}>
              <Trash2 size={14} />
            </Button>
          </div>
        </div>
      ))}

      <ConfirmDialog
        open={!!confirmDoc}
        onClose={() => { setConfirmDoc(null); setDeleteLoading(false) }}
        onConfirm={() => { if (confirmDoc) handleDelete(confirmDoc) }}
        title={confirmDoc ? `Delete ${confirmDoc.name}?` : ''}
        description="This cannot be undone."
        confirmLabel="Delete"
        loading={deleteLoading}
      />
    </div>
  )
}
