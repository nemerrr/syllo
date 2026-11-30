import { createServerSupabaseClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export const runtime = 'nodejs'

export async function POST() {
  const supabase = createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY
  if (!STRIPE_SECRET_KEY) {
    return NextResponse.json({ error: 'Stripe not configured' }, { status: 503 })
  }

  // Get the user's Stripe customer ID from their profile
  const { data: profile } = await supabase
    .from('student_profiles')
    .select('stripe_customer_id')
    .eq('user_id', user.id)
    .single()

  if (!profile?.stripe_customer_id) {
    return NextResponse.json({ error: 'No subscription found' }, { status: 404 })
  }

  // Determine return URL
  const appUrl = process.env.NEXT_PUBLIC_APP_URL
    || (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'http://localhost:3000')

  try {
    const res = await fetch('https://api.stripe.com/v1/billing_portal/sessions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${STRIPE_SECRET_KEY}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        'customer': profile.stripe_customer_id,
        'return_url': `${appUrl}/settings`,
      }).toString(),
    })

    if (!res.ok) {
      const err = await res.json()
      console.error('Stripe portal error:', err)
      return NextResponse.json({ error: 'Failed to create portal session' }, { status: 500 })
    }

    const session = await res.json()
    return NextResponse.json({ url: session.url })
  } catch (err) {
    console.error('Stripe portal exception:', err)
    return NextResponse.json({ error: 'Failed to create portal session' }, { status: 500 })
  }
}
