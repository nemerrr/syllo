import { createServerSupabaseClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export const runtime = 'nodejs'

export async function POST() {
  let supabase
  try {
    supabase = createServerSupabaseClient()
  } catch (err) {
    console.error('Stripe checkout: failed to create supabase client:', err)
    return NextResponse.json({ error: 'Auth service error' }, { status: 500 })
  }

  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError) {
    console.error('Stripe checkout: auth error:', authError.message)
    return NextResponse.json({ error: 'Authentication failed' }, { status: 401 })
  }
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY
  const STRIPE_PRO_PRICE_ID = process.env.STRIPE_PRO_PRICE_ID

  if (!STRIPE_SECRET_KEY || !STRIPE_PRO_PRICE_ID) {
    console.error('Stripe checkout: missing env vars', { key: !!STRIPE_SECRET_KEY, price: !!STRIPE_PRO_PRICE_ID })
    return NextResponse.json({ error: 'Payment system not configured' }, { status: 503 })
  }

  // Determine the base URL for success/cancel redirects
  const appUrl = process.env.NEXT_PUBLIC_APP_URL
    || (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'http://localhost:3000')

  try {
    const res = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${STRIPE_SECRET_KEY}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        'mode': 'subscription',
        'client_reference_id': user.id,
        'customer_email': user.email || '',
        'line_items[0][price]': STRIPE_PRO_PRICE_ID,
        'line_items[0][quantity]': '1',
        'success_url': `${appUrl}/settings?upgrade=success`,
        'cancel_url': `${appUrl}/settings?upgrade=cancelled`,
      }).toString(),
    })

    if (!res.ok) {
      const err = await res.json()
      console.error('Stripe checkout error:', err)
      return NextResponse.json({ error: 'Failed to create checkout session' }, { status: 502 })
    }

    const session = await res.json()
    if (!session.url) {
      console.error('Stripe checkout: no URL returned', session)
      return NextResponse.json({ error: 'Checkout session created but no URL' }, { status: 502 })
    }
    return NextResponse.json({ url: session.url })
  } catch (err) {
    console.error('Stripe checkout exception:', err)
    return NextResponse.json({ error: 'Payment service unavailable' }, { status: 503 })
  }
}
