import { createClient } from '@supabase/supabase-js'

const DAILY_LIMIT = 200 // free tier: 200 requests/day

async function sha256(text: string): Promise<string> {
  const encoder = new TextEncoder()
  const data = encoder.encode(text)
  const hashBuffer = await crypto.subtle.digest('SHA-256', data)
  return Array.from(new Uint8Array(hashBuffer))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('')
}

export interface ValidKeyResult {
  valid: true
  userId: string
  keyId: string
}

export interface InvalidKeyResult {
  valid: false
  error: string
  status: number
}

export type KeyValidationResult = ValidKeyResult | InvalidKeyResult

export async function validateApiKey(authHeader: string | null | undefined): Promise<KeyValidationResult> {
  if (!authHeader?.startsWith('Bearer syllo_')) {
    return { valid: false, error: 'Missing or invalid API key. Pass Authorization: Bearer syllo_...', status: 401 }
  }

  const key = authHeader.slice(7)
  const hash = await sha256(key)

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )

  const { data, error } = await supabase
    .from('api_keys')
    .select('id, user_id, is_active, daily_usage, daily_reset_at, usage_count')
    .eq('key_hash', hash)
    .single()

  if (error || !data) {
    return { valid: false, error: 'API key not found', status: 401 }
  }

  if (!data.is_active) {
    return { valid: false, error: 'API key has been revoked', status: 401 }
  }

  // Reset daily counter if 24h has passed
  const resetAt = new Date(data.daily_reset_at)
  const now = new Date()
  let dailyUsage = data.daily_usage

  if (now.getTime() - resetAt.getTime() > 24 * 60 * 60 * 1000) {
    dailyUsage = 0
    await supabase
      .from('api_keys')
      .update({ daily_usage: 0, daily_reset_at: now.toISOString() })
      .eq('id', data.id)
  }

  if (dailyUsage >= DAILY_LIMIT) {
    return {
      valid: false,
      error: `Daily rate limit exceeded (${DAILY_LIMIT} requests/day). Resets every 24 hours.`,
      status: 429,
    }
  }

  // Atomic increment with optimistic lock to prevent race conditions
  const { data: updated } = await supabase
    .from('api_keys')
    .update({
      usage_count: (data.usage_count || 0) + 1,
      daily_usage: dailyUsage + 1,
      last_used_at: now.toISOString(),
    })
    .eq('id', data.id)
    .eq('daily_usage', dailyUsage)
    .select('daily_usage')

  // If optimistic lock failed (concurrent request), re-read and check limit
  if (!updated || updated.length === 0) {
    const { data: fresh } = await supabase
      .from('api_keys')
      .select('daily_usage')
      .eq('id', data.id)
      .single()
    if ((fresh?.daily_usage ?? 0) >= DAILY_LIMIT) {
      return { valid: false, error: `Daily rate limit exceeded (${DAILY_LIMIT} requests/day).`, status: 429 }
    }
    // Retry once
    await supabase
      .from('api_keys')
      .update({ daily_usage: (fresh?.daily_usage ?? 0) + 1, usage_count: (data.usage_count || 0) + 1, last_used_at: now.toISOString() })
      .eq('id', data.id)
  }

  return { valid: true, userId: data.user_id, keyId: data.id }
}
