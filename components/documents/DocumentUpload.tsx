'use client'

import { useState, useCallback } from 'react'
import { useDropzone } from 'react-dropzone'
import { Upload, FileText, X, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface UploadingFile {
  file: File
  status: 'uploading' | 'processing' | 'done' | 'error'
  progress: number
  docId?: string
  error?: string
}

interface DocumentUploadProps {
  courseId: string
  userId: string
  onUploadComplete: (doc: {
    id: string
    name: string
    file_type: string
    file_size: number
    status: string
    page_count: number
    summary: string | null
    created_at: string
  }) => void
}

export default function DocumentUpload({ courseId, onUploadComplete }: DocumentUploadProps) {
  const [uploadingFiles, setUploadingFiles] = useState<UploadingFile[]>([])

  const updateFile = (name: string, update: Partial<UploadingFile>) => {
    setUploadingFiles(prev => prev.map(f => f.file.name === name ? { ...f, ...update } : f))
  }

  const processFile = async (file: File) => {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('courseId', courseId)

    // Upload
    let docId: string
    try {
      const uploadRes = await fetch('/api/documents/upload', { method: 'POST', body: formData })
      const uploadData = await uploadRes.json().catch(() => ({}))
      if (!uploadRes.ok) {
        const errMsg = uploadData.error || 'Upload failed'
        updateFile(file.name, { status: 'error', error: errMsg })
        toast.error(errMsg)
        return
      }
      docId = uploadData.documentId
      updateFile(file.name, { status: 'processing', progress: 50, docId })
    } catch {
      updateFile(file.name, { status: 'error', error: 'Upload failed' })
      toast.error(`Failed to upload ${file.name}`)
      return
    }

    // Process
    try {
      const processRes = await fetch('/api/documents/process', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ documentId: docId }),
      })
      const doc = await processRes.json().catch(() => ({}))
      if (!processRes.ok) {
        const errMsg = doc.error === 'daily_limit'
          ? `Daily credit limit reached. ${doc.plan === 'free' ? 'Upgrade for more.' : 'Resets at midnight.'}`
          : 'Processing failed'
        updateFile(file.name, { status: 'error', error: errMsg })
        toast.error(errMsg)
        return
      }
      updateFile(file.name, { status: 'done', progress: 100 })
      onUploadComplete(doc)
      toast.success(`${file.name} processed successfully`)
    } catch {
      updateFile(file.name, { status: 'error', error: 'Processing failed' })
      toast.error(`Failed to process ${file.name}`)
    }
  }

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    const newFiles: UploadingFile[] = acceptedFiles.map(f => ({
      file: f,
      status: 'uploading',
      progress: 0,
    }))
    setUploadingFiles(prev => [...prev, ...newFiles])

    for (const file of acceptedFiles) {
      await processFile(file)
    }
  }, [courseId]) // eslint-disable-line react-hooks/exhaustive-deps

  const onDropRejected = useCallback(() => {
    toast.error('Only PDF, DOCX, and TXT files are supported.')
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    onDropRejected,
    accept: {
      'application/pdf': ['.pdf'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
      'text/plain': ['.txt'],
    },
    maxSize: 50 * 1024 * 1024,
  })

  const remove = (name: string) => setUploadingFiles(prev => prev.filter(f => f.file.name !== name))

  return (
    <div className="space-y-3">
      <div
        {...getRootProps()}
        className={cn(
          'border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all',
          isDragActive ? 'border-indigo-500 bg-indigo-500/5' : 'border-zinc-700 hover:border-zinc-600 hover:bg-zinc-800/30'
        )}
      >
        <input {...getInputProps()} />
        <Upload size={32} className={cn('mx-auto mb-3', isDragActive ? 'text-indigo-400' : 'text-zinc-600')} />
        <p className="text-sm font-medium text-zinc-300">
          {isDragActive ? 'Drop files here...' : 'Drag & drop files, or click to browse'}
        </p>
        <p className="text-xs text-zinc-500 mt-1">PDF, DOCX, TXT · up to 50MB each</p>
      </div>

      {uploadingFiles.length > 0 && (
        <div className="space-y-2">
          {uploadingFiles.map(({ file, status, error }) => (
            <div key={file.name} className="flex items-center gap-3 p-3 bg-zinc-800/50 rounded-lg border border-zinc-700/50">
              <FileText size={16} className="text-zinc-400 flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="text-sm text-zinc-300 truncate">{file.name}</div>
                <div className="text-xs text-zinc-500">
                  {status === 'uploading' && 'Uploading...'}
                  {status === 'processing' && 'Processing & generating embeddings...'}
                  {status === 'done' && 'Ready'}
                  {status === 'error' && (error || 'Failed')}
                </div>
              </div>
              {status === 'uploading' || status === 'processing' ? (
                <Loader2 size={14} className="text-indigo-400 animate-spin flex-shrink-0" />
              ) : status === 'done' ? (
                <div className="w-4 h-4 rounded-full bg-emerald-500 flex items-center justify-center flex-shrink-0">
                  <div className="w-2 h-2 bg-white rounded-full" />
                </div>
              ) : (
                <Button variant="ghost" size="sm" onClick={() => remove(file.name)}>
                  <X size={14} />
                </Button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
