'use client'

import { useState, useEffect } from 'react'
import DocumentUpload from '@/components/documents/DocumentUpload'
import DocumentList from '@/components/documents/DocumentList'

interface CourseKnowledgeBaseProps {
  courseId: string
  userId: string
  initialDocuments: Array<{
    id: string
    name: string
    file_type: string
    file_size: number
    status: string
    page_count: number
    summary: string | null
    created_at: string
  }>
  onCountChange?: (count: number) => void
}

export default function CourseKnowledgeBase({ courseId, userId, initialDocuments, onCountChange }: CourseKnowledgeBaseProps) {
  const [documents, setDocuments] = useState(initialDocuments)

  useEffect(() => {
    onCountChange?.(documents.length)
  }, [documents.length, onCountChange])

  function handleUploadComplete(doc: typeof initialDocuments[0]) {
    setDocuments(prev => {
      // Deduplicate: replace if already present (prevents flash), otherwise prepend
      const exists = prev.some(d => d.id === doc.id)
      if (exists) return prev.map(d => d.id === doc.id ? doc : d)
      return [doc, ...prev]
    })
  }

  function handleDelete(docId: string) {
    setDocuments(prev => prev.filter(d => d.id !== docId))
  }

  return (
    <div className="space-y-6">
      <DocumentUpload courseId={courseId} userId={userId} onUploadComplete={handleUploadComplete} />
      <DocumentList documents={documents} onDelete={handleDelete} />
    </div>
  )
}
