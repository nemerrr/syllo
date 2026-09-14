'use client'

import { useState } from 'react'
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
}

export default function CourseKnowledgeBase({ courseId, userId, initialDocuments }: CourseKnowledgeBaseProps) {
  const [documents, setDocuments] = useState(initialDocuments)

  function handleUploadComplete(doc: typeof initialDocuments[0]) {
    setDocuments(prev => [doc, ...prev])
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
