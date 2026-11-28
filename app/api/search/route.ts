import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { searchCourseDocuments, searchAllDocuments } from '@/services/search/retrieval'

export const runtime = 'edge'

export async function POST(request: NextRequest) {
  try {
    const supabase = createServerSupabaseClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const body = await request.json()
    const { query, courseId } = body
    const limit = Math.min(Math.max(Number(body.limit) || 8, 1), 50)
    if (!query) return NextResponse.json({ error: 'query required' }, { status: 400 })

    const results = courseId
      ? await searchCourseDocuments(query, courseId, user.id, limit)
      : await searchAllDocuments(query, user.id, limit)

    return NextResponse.json(results)
  } catch (e) {
    console.error('Search error:', e)
    return NextResponse.json({ error: 'Search failed' }, { status: 500 })
  }
}
