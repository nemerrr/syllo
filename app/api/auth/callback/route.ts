import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { NextResponse, type NextRequest } from 'next/server'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const code = searchParams.get('code')
  let next = searchParams.get('next') ?? '/dashboard'
  // Prevent open redirect — only allow relative paths
  if (!next.startsWith('/') || next.startsWith('//')) {
    next = '/dashboard'
  }

  const appUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.syllolb.com'

  if (code) {
    const cookieStore = cookies()
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() { return cookieStore.getAll() },
          setAll(cookiesToSet) {
            try {
              cookiesToSet.forEach(({ name, value, options }) =>
                cookieStore.set(name, value, options)
              )
            } catch {}
          },
        },
      }
    )

    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) {
      // For OAuth users, ensure profile exists — redirect new users to onboarding
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        const { data: profile } = await supabase
          .from('student_profiles')
          .select('onboarding_completed')
          .eq('user_id', user.id)
          .single()

        if (!profile) {
          // New OAuth user — create minimal profile and send to onboarding
          const fullName = user.user_metadata?.full_name || user.user_metadata?.name || ''
          await supabase.from('student_profiles').upsert({
            user_id: user.id,
            full_name: fullName,
            onboarding_completed: false,
          }, { onConflict: 'user_id' })
          return NextResponse.redirect(`${appUrl}/onboarding`)
        }

        if (!profile.onboarding_completed) {
          return NextResponse.redirect(`${appUrl}/onboarding`)
        }
      }
      return NextResponse.redirect(`${appUrl}${next}`)
    }
  }

  // If code exchange fails, redirect to login with error
  return NextResponse.redirect(`${appUrl}/login?error=auth_callback_failed`)
}
