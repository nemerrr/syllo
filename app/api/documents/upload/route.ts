import { createServerSupabaseClient, createServiceClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export const runtime = 'nodejs'
export const maxDuration = 60

const ALLOWED_EXTENSIONS = /\.(pdf|docx|doc|txt|pptx)$/i
const ALLOWED_MIME_TYPES = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/msword',
  'text/plain',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
]

// Magic byte signatures for allowed file types
function validateMagicBytes(buffer: Buffer, filename: string): boolean {
  if (filename.match(/\.pdf$/i)) {
    return buffer.slice(0, 4).toString('ascii') === '%PDF'
  }
  if (filename.match(/\.(docx|pptx)$/i)) {
    // ZIP-based Office formats start with PK
    return buffer[0] === 0x50 && buffer[1] === 0x4B
  }
  if (filename.match(/\.doc$/i)) {
    // Old .doc starts with D0 CF
    return buffer[0] === 0xD0 && buffer[1] === 0xCF
  }
  // .txt — no magic bytes, accept
  return true
}

export async function POST(req: Request) {
  try {
  const supabase = createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  let formData: FormData
  try {
    formData = await req.formData()
  } catch {
    return NextResponse.json({ error: 'Invalid form data' }, { status: 400 })
  }
  const file = formData.get('file') as File
  const courseId = formData.get('courseId') as string

  if (!file || !courseId) {
    return NextResponse.json({ error: 'Missing file or courseId' }, { status: 400 })
  }

  // Verify courseId belongs to this user (IDOR prevention)
  const { data: course } = await supabase
    .from('courses')
    .select('id')
    .eq('id', courseId)
    .eq('user_id', user.id)
    .single()

  if (!course) {
    return NextResponse.json({ error: 'Course not found' }, { status: 404 })
  }

  if (file.size > 50 * 1024 * 1024) {
    return NextResponse.json({ error: 'File too large (max 50MB)' }, { status: 400 })
  }

  if (!ALLOWED_MIME_TYPES.includes(file.type) && !ALLOWED_EXTENSIONS.test(file.name)) {
    return NextResponse.json({ error: 'Unsupported file type. Allowed: PDF, DOCX, DOC, TXT, PPTX' }, { status: 400 })
  }

  const buffer = Buffer.from(await file.arrayBuffer())

  // Magic byte validation — prevents file type spoofing
  if (!validateMagicBytes(buffer, file.name)) {
    return NextResponse.json({ error: 'File content does not match its extension' }, { status: 400 })
  }

  const serviceClient = createServiceClient()
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
  const filePath = `${user.id}/${courseId}/${Date.now()}-${safeName}`

  const { error: uploadError } = await serviceClient.storage
    .from('documents')
    .upload(filePath, buffer, { contentType: file.type })

  if (uploadError) {
    return NextResponse.json({ error: uploadError.message }, { status: 500 })
  }

  const { data: doc, error: dbError } = await supabase
    .from('documents')
    .insert({
      user_id: user.id,
      course_id: courseId,
      name: file.name,
      file_path: filePath,
      file_type: file.type,
      file_size: file.size,
      status: 'processing',
    })
    .select()
    .single()

  if (dbError) {
    // Clean up orphaned file if DB insert fails
    await serviceClient.storage.from('documents').remove([filePath])
    return NextResponse.json({ error: dbError.message }, { status: 500 })
  }

  return NextResponse.json({ documentId: doc.id, status: 'processing' })
  } catch (err) {
    console.error('Document upload error:', err)
    return NextResponse.json({ error: 'Upload failed' }, { status: 500 })
  }
}

export async function DELETE(req: Request) {
  try {
  const supabase = createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
  const { searchParams } = new URL(req.url)
  const id = searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 })
  if (!UUID_RE.test(id)) return NextResponse.json({ error: 'Invalid ID format' }, { status: 400 })

  // Fetch file_path before deleting so we can clean up storage
  const { data: doc } = await supabase
    .from('documents')
    .select('file_path')
    .eq('id', id)
    .eq('user_id', user.id)
    .single()

  // Only delete chunks if the document actually belongs to this user
  if (!doc) {
    return NextResponse.json({ error: 'Document not found' }, { status: 404 })
  }

  const { error: chunkError } = await supabase.from('document_chunks').delete().eq('document_id', id)
  if (chunkError) console.error('Failed to delete chunks:', chunkError)

  const { error } = await supabase
    .from('documents')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id)

  if (error) {
    console.error('[documents DELETE]', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }

  // Delete the actual file from storage
  if (doc?.file_path) {
    await createServiceClient().storage.from('documents').remove([doc.file_path])
  }

  return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('Document delete error:', err)
    return NextResponse.json({ error: 'Delete failed' }, { status: 500 })
  }
}
