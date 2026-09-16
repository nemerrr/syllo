// Simple in-memory rate limiter (per-user, per-route)
const store = new Map<string, { count: number; resetAt: number }>()

export function rateLimit(userId: string, route: string, maxPerMinute: number): boolean {
  const key = `${userId}:${route}`
  const now = Date.now()
  const entry = store.get(key)

  if (!entry || now > entry.resetAt) {
    store.set(key, { count: 1, resetAt: now + 60_000 })
    return true // allowed
  }

  if (entry.count >= maxPerMinute) {
    return false // blocked
  }

  entry.count++
  return true // allowed
}
