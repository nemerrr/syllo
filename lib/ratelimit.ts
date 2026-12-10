/**
 * In-memory sliding-window rate limiter.
 * Works on both Edge and Node runtimes — no DB calls.
 *
 * On serverless, each isolate gets its own map, so limits are per-instance.
 * This is intentional: it catches rapid-fire abuse from a single client
 * without adding latency. The credit system handles global daily limits.
 */

const windows = new Map<string, number[]>()

// Prune stale entries every 60 s to prevent memory growth
let lastPrune = Date.now()
const PRUNE_INTERVAL = 60_000

function prune() {
  const now = Date.now()
  if (now - lastPrune < PRUNE_INTERVAL) return
  lastPrune = now
  const cutoff = now - 120_000 // keep 2 min of history max
  windows.forEach((timestamps, key) => {
    const fresh = timestamps.filter(t => t > cutoff)
    if (fresh.length === 0) windows.delete(key)
    else windows.set(key, fresh)
  })
}

/**
 * Check whether a request is allowed under the sliding window.
 * @param userId   – authenticated user ID
 * @param route    – logical route name (e.g. "chat", "solve")
 * @param limit    – max requests allowed in the window
 * @param windowMs – window size in ms (default 60 000 = 1 min)
 * @returns true if allowed, false if rate-limited
 */
export function rateLimit(
  userId: string,
  route: string,
  limit: number,
  windowMs = 60_000,
): boolean {
  prune()

  const key = `${userId}:${route}`
  const now = Date.now()
  const cutoff = now - windowMs

  const timestamps = windows.get(key) ?? []
  const recent = timestamps.filter(t => t > cutoff)

  if (recent.length >= limit) {
    windows.set(key, recent)
    return false
  }

  recent.push(now)
  windows.set(key, recent)
  return true
}

/** Per-route limits: requests per minute */
export const RATE_LIMITS: Record<string, number> = {
  chat: 20,
  solve: 10,
  agent: 10,
  revision: 8,
  quiz: 5,
  tts: 15,
  transcribe: 10,
  'read-image': 10,
  'extract-text': 15,
  panic: 5,
  planner: 5,
}
