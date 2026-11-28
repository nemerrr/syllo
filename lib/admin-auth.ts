import { createServerSupabaseClient, createServiceClient } from '@/lib/supabase/server'
import { isAdmin } from '@/lib/admin'
import { cookies } from 'next/headers'

/**
 * Robust admin auth check with fallback.
 * Primary: cookie-based session via createServerSupabaseClient
 * Fallback: read auth token cookie directly and verify via service client
 */
export async function getAdminUser() {
  // Primary: cookie-based auth
  const supabase = createServerSupabaseClient()
  const { data: { user }, error } = await supabase.auth.getUser()

  if (user && isAdmin(user.email || '')) {
    return user
  }

  // Fallback: read the access token from cookies directly
  const cookieStore = cookies()
  const allCookies = cookieStore.getAll()
  const tokenCookie = allCookies.find(c => c.name.includes('auth-token'))

  if (tokenCookie) {
    try {
      let accessToken = tokenCookie.value
      try {
        const parsed = JSON.parse(accessToken)
        if (parsed.access_token) accessToken = parsed.access_token
      } catch {
        // Not JSON, use as-is
      }

      const service = createServiceClient()
      const { data: { user: serviceUser } } = await service.auth.getUser(accessToken)
      if (serviceUser && isAdmin(serviceUser.email || '')) {
        return serviceUser
      }
    } catch (e) {
      console.error('admin auth fallback error:', e)
    }
  }

  console.error('admin auth failed:', {
    primaryUser: user?.email || null,
    primaryError: error?.message || null,
  })

  return null
}
