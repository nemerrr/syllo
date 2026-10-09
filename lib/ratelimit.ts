import { createServiceClient } from '@/lib/supabase/server'

/**
 * DB-backed rate limiter using Supabase daily_credits table as a proxy.
 * Counts how many times userId has performed `route` today.
 * Returns true if allowed, false if blocked.
 */
export async function rateLimit(userId: string, route: string, maxPerMinute: number): Promise<boolean> {
  try {
    const client = createServiceClient()
    const windowStart = new Date(Date.now() - 60_000).toISOString()

    const { count } = await client
      .from('rate_limit_log')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('route', route)
      .gte('created_at', windowStart)

    if ((count ?? 0) >= maxPerMinute) return false

    await client.from('rate_limit_log').insert({ user_id: userId, route })
    return true
  } catch {
    // If rate limit table doesn't exist, allow the request
    return true
  }
}
