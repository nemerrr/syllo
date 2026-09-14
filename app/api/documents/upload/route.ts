import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient, createServiceClient } from '@/lib/supabase/server'

export async function POST(request: NextRequest) {
  try {
    const supabase = createServerSupabaseClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const formData = await request.formData()
    const file = formData.get('file') as File
    const courseId = formData.get('courseId') as string

    if (!file || !courseId) {
      return NextResponse.json({ error: 'File and courseId required' }, { status: 400 })
    }

    const serviceClient = createServiceClient()

    // Upload to Supabase Storage
    const filePath = `${user.id}/${courseId}/${Date.now()}_${file.name}`
    const buffer = Buffer.from(await file.arrayBuffer())

    const { error: uploadError } = await serviceClient.storage
      .from('documents')
      .upload(filePath, buffer, { contentType: file.type })

    if (uploadError) {
      // If bucket doesn't exist or upload fails, store without actual file
      console.error('Storage upload error:', uploadError)
    }

    // Create document record
    const { data: doc, error: dbError } = await supabase
      .from('documents')
      .insert({
        user_id: user.id,
        course_id: courseId,
        name: file.name,
        file_path: uploadError ? `local/${filePath}` : filePath,
        file_type: file.type,
        file_size: file.size,
        status: 'uploading',
      })
      .select()
      .single()

    if (dbError) throw dbError

    // Store file content for processing (in memory for now)
    // We'll re-pass file buffer to the process route via a temp approach
    // Instead, we store the buffer as base64 in a temporary field or just return doc

    return NextResponse.json(doc)
  } catch (e) {
    console.error('Upload error:', e)
    return NextResponse.json({ error: 'Upload failed' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const supabase = createServerSupabaseClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 })

    // Delete chunks first
    await supabase.from('document_chunks').delete().eq('document_id', id)

    // Delete document record
    const { error } = await supabase
      .from('documents')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id)

    if (error) throw error
    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Delete failed' }, { status: 500 })
  }
}
