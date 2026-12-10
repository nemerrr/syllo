/**
 * Client-side credits cache.
 * Prevents repeated /api/ai/credits polling across components and navigations.
 * All consumers share a single in-flight request and cached result.
 */

export interface CreditData {
  used: number
  limit: number
  plan: string
  remaining: number
}

let cached: CreditData | null = null
let cachedAt = 0
let inflight: Promise<CreditData | null> | null = null

const CACHE_TTL = 30_000 // 30 seconds

function doFetch(): Promise<CreditData | null> {
  return fetch('/api/ai/credits')
    .then(r => (r.ok ? r.json() : null))
    .then((d: CreditData | null) => {
      if (d) {
        cached = d
        cachedAt = Date.now()
      }
      inflight = null
      return d
    })
    .catch(() => {
      inflight = null
      return cached // return stale on error
    })
}

/** Get credits, using cache if fresh. Multiple callers share one in-flight request. */
export function getCredits(force = false): Promise<CreditData | null> {
  if (!force && cached && Date.now() - cachedAt < CACHE_TTL) {
    return Promise.resolve(cached)
  }
  if (!inflight) {
    inflight = doFetch()
  }
  return inflight
}

/** Force-refresh and return fresh data. */
export function refreshCredits(): Promise<CreditData | null> {
  return getCredits(true)
}
