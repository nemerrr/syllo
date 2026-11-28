import { createServerSupabaseClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'

export const runtime = 'edge'

export async function POST() {
  const supabase = createServerSupabaseClient()
  await supabase.auth.signOut()

  // Clear all supabase auth cookies manually to ensure they're removed
  const cookieStore = cookies()
  for (const cookie of cookieStore.getAll()) {
    if (cookie.name.includes('auth-token')) {
      cookieStore.delete(cookie.name)
    }
  }

  return NextResponse.redirect(
    new URL('/login', process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'),
    { status: 302 }
  )
}
