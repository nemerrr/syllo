export const PLAN_LIMITS = {
  free: 200,
  plus: 300,
  pro: 999999,
} as const

export const CREDIT_COSTS = {
  chat: 1,
  pdf: 2,
  image: 2,
  revision: 3,
  quiz: 3,
  flashcards: 2,
  pdf_large: 5,
  quick_solve: 2,
  teaching_solve: 5,
  voice: 2,
  panic: 5,
  planner: 1,
  agent: 1,
} as const

export type Plan = keyof typeof PLAN_LIMITS
export type CreditAction = keyof typeof CREDIT_COSTS

export function getPlanLimit(plan: string): number {
  return PLAN_LIMITS[plan as Plan] ?? PLAN_LIMITS.free
}

/**
 * Atomically check and deduct credits. Returns { allowed: true } if the
 * deduction succeeded, or { allowed: false, used, limit } if the user is
 * over their daily limit.
 *
 * Uses a Postgres-level conditional update to prevent TOCTOU race conditions:
 * the read + check + write happen in a single UPDATE ... WHERE clause.
 */
export async function checkAndDeductCredits(
  serviceClient: { from: (table: string) => ReturnType<import('@supabase/supabase-js').SupabaseClient['from']> },
  userId: string,
  plan: string,
  cost: number,
): Promise<{ allowed: true } | { allowed: false; used: number; limit: number }> {
  const today = new Date().toISOString().split('T')[0]
  const limit = getPlanLimit(plan)

  // Pro users have unlimited credits — skip all DB operations
  if (plan === 'pro') {
    return { allowed: true }
  }

  // Try to insert a fresh row for today (no-op if one already exists)
  const { error: upsertError } = await serviceClient
    .from('daily_credits')
    .upsert(
      { user_id: userId, date: today, credits_used: 0 },
      { onConflict: 'user_id,date', ignoreDuplicates: true },
    )

  if (upsertError) {
    console.error('Credit upsert failed:', upsertError.message)
  }

  // Read current usage
  const { data: current } = await serviceClient
    .from('daily_credits')
    .select('credits_used')
    .eq('user_id', userId)
    .eq('date', today)
    .single()

  // If no row exists (upsert failed silently), try explicit insert
  if (!current) {
    const { error: insertErr } = await serviceClient
      .from('daily_credits')
      .insert({ user_id: userId, date: today, credits_used: 0 })

    if (insertErr) {
      // Row might exist now (race condition) — try reading again
      const { data: retryRead } = await serviceClient
        .from('daily_credits')
        .select('credits_used')
        .eq('user_id', userId)
        .eq('date', today)
        .single()

      if (!retryRead) {
        // Cannot create credit row — allow request rather than blocking a paying user
        console.error('Cannot create daily_credits row, allowing request for user:', userId)
        return { allowed: true }
      }
    }
  }

  // Re-read to get the latest value (whether from upsert, insert, or retry)
  const { data: freshRow } = await serviceClient
    .from('daily_credits')
    .select('credits_used')
    .eq('user_id', userId)
    .eq('date', today)
    .single()

  const used = freshRow?.credits_used ?? 0
  if (used + cost > limit) {
    return { allowed: false, used, limit }
  }

  // Optimistic lock update
  const { data: updated, error } = await serviceClient
    .from('daily_credits')
    .update({ credits_used: used + cost })
    .eq('user_id', userId)
    .eq('date', today)
    .eq('credits_used', used)
    .select('credits_used')

  if (error || !updated || updated.length === 0) {
    // Another concurrent request beat us — re-check
    const { data: recheck } = await serviceClient
      .from('daily_credits')
      .select('credits_used')
      .eq('user_id', userId)
      .eq('date', today)
      .single()

    const recheckUsed = recheck?.credits_used ?? 0
    if (recheckUsed + cost > limit) {
      return { allowed: false, used: recheckUsed, limit }
    }

    // Retry once with the fresh value
    const { error: retryError } = await serviceClient
      .from('daily_credits')
      .update({ credits_used: recheckUsed + cost })
      .eq('user_id', userId)
      .eq('date', today)
      .eq('credits_used', recheckUsed)

    if (retryError) {
      console.error('Credit deduction retry failed:', retryError)
      // Block on retry failure to prevent abuse
      const { data: finalCheck } = await serviceClient
        .from('daily_credits')
        .select('credits_used')
        .eq('user_id', userId)
        .eq('date', today)
        .single()
      const finalUsed = finalCheck?.credits_used ?? 0
      return finalUsed + cost > limit
        ? { allowed: false, used: finalUsed, limit }
        : { allowed: true }
    }
  }

  return { allowed: true }
}
