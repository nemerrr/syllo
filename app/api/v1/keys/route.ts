import { NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { createClient } from '@supabase/supabase-js'
import { generateApiKey } from '@/lib/api/generate-key'

// Node runtime needed for crypto operations
export const runtime = 'nodejs'

async function sha256(text: string): Promise<string> {
  const encoder = new TextEncoder()
  const data = encoder.encode(text)
  const hashBuffer = await crypto.subtle.digest('SHA-256', data)
  return Array.from(new Uint8Array(hashBuffer))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('')
}

/**
 * GET /api/v1/keys
 * List all your API keys (requires Syllo login session)
 *
 * POST /api/v1/keys
 * Create a new API key
 * Body: { "name": "My App" }
 * Returns: { "key": "syllo_live_...", "id": "...", "prefix": "..." }
 * ⚠️ The full key is only shown ONCE. Store it securely.
 *
 * DELETE /api/v1/keys
 * Revoke a key
 * Body: { "id": "uuid" }
 */

export async function GET() {
  const supabase = createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized — log in to Syllo first' }, { status: 401 })
  }

  const { data: keys, error } = await supabase
    .from('api_keys')
    .select('id, name, key_prefix, usage_count, daily_usage, last_used_at, is_active, created_at')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  if (error) {
    console.error('[api-keys]', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }

  return NextResponse.json({ keys: keys ?? [] })
}

export async function POST(req: Request) {
  const supabase = createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized — log in to Syllo first' }, { status: 401 })
  }

  let body: { name?: string }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const name = String(body.name || '').trim().slice(0, 100)
  if (!name) {
    return NextResponse.json({ error: '`name` is required (e.g. "My App")' }, { status: 400 })
  }

  // Check existing key count (max 10 per user)
  const { count } = await supabase
    .from('api_keys')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', user.id)
    .eq('is_active', true)

  if ((count ?? 0) >= 10) {
    return NextResponse.json({ error: 'Maximum 10 active API keys per account' }, { status: 400 })
  }

  const { key, prefix } = generateApiKey()
  const hash = await sha256(key)

  // Use service role to bypass RLS for the insert (we've already validated the user above)
  const serviceClient = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )

  const { data, error } = await serviceClient
    .from('api_keys')
    .insert({ user_id: user.id, name, key_prefix: prefix, key_hash: hash })
    .select('id, name, key_prefix, created_at')
    .single()

  if (error) {
    console.error('[api-keys]', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }

  return NextResponse.json({
    key,           // ⚠️ shown only once
    id: data.id,
    name: data.name,
    prefix: data.key_prefix,
    created_at: data.created_at,
    warning: 'Save this key now — it will not be shown again.',
  }, { status: 201 })
}

export async function DELETE(req: Request) {
  const supabase = createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized — log in to Syllo first' }, { status: 401 })
  }

  let body: { id?: string }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  if (!body.id) {
    return NextResponse.json({ error: '`id` is required' }, { status: 400 })
  }

  const { error } = await supabase
    .from('api_keys')
    .update({ is_active: false })
    .eq('id', body.id)
    .eq('user_id', user.id)

  if (error) {
    console.error('[api-keys]', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }

  return NextResponse.json({ success: true, message: 'API key revoked' })
}
