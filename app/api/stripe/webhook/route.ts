import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import * as crypto from 'crypto'

export const runtime = 'nodejs'

// Disable Next.js body parsing so we can read the raw body for signature verification
export const dynamic = 'force-dynamic'

// ── Stripe webhook signature verification ──
function verifyStripeSignature(
  payload: string,
  sigHeader: string,
  secret: string,
  tolerance = 300 // 5 minutes
): boolean {
  const parts = sigHeader.split(',').reduce<Record<string, string[]>>((acc, part) => {
    const [key, val] = part.split('=')
    if (!acc[key]) acc[key] = []
    acc[key].push(val)
    return acc
  }, {})

  const timestamp = parts['t']?.[0]
  const signatures = parts['v1'] || []

  if (!timestamp || signatures.length === 0) return false

  // Check timestamp tolerance
  const ts = parseInt(timestamp, 10)
  if (Math.abs(Date.now() / 1000 - ts) > tolerance) return false

  // Compute expected signature
  const signedPayload = `${timestamp}.${payload}`
  const expected = crypto
    .createHmac('sha256', secret)
    .update(signedPayload, 'utf8')
    .digest('hex')

  // Compare against all v1 signatures using timing-safe comparison
  return signatures.some(sig => {
    try {
      const sigBuf = Buffer.from(sig, 'hex')
      const expectedBuf = Buffer.from(expected, 'hex')
      if (sigBuf.length !== expectedBuf.length) return false
      return crypto.timingSafeEqual(sigBuf, expectedBuf)
    } catch {
      return false
    }
  })
}

export async function POST(req: Request) {
  const STRIPE_WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET
  const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY

  if (!STRIPE_WEBHOOK_SECRET || !STRIPE_SECRET_KEY) {
    console.error('Missing STRIPE_WEBHOOK_SECRET or STRIPE_SECRET_KEY')
    return NextResponse.json({ error: 'Server misconfigured' }, { status: 500 })
  }

  // Read raw body
  const rawBody = await req.text()
  const sigHeader = req.headers.get('stripe-signature')

  if (!sigHeader) {
    return NextResponse.json({ error: 'Missing stripe-signature header' }, { status: 400 })
  }

  // Verify signature
  if (!verifyStripeSignature(rawBody, sigHeader, STRIPE_WEBHOOK_SECRET)) {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 })
  }

  let event: { type: string; data: { object: Record<string, string> } }
  try {
    event = JSON.parse(rawBody)
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const supabase = createServiceClient()

  try {
    switch (event.type) {
      // ── Checkout completed ──
      case 'checkout.session.completed': {
        const session = event.data.object
        const userId = session.client_reference_id
        const customerId = session.customer
        const subscriptionId = session.subscription

        if (!userId) {
          console.error('checkout.session.completed: no client_reference_id')
          break
        }

        // Update plan to 'pro' and store Stripe customer ID + subscription ID
        const updatePayload: Record<string, string> = {
          plan: 'pro',
          updated_at: new Date().toISOString(),
        }
        if (customerId) updatePayload.stripe_customer_id = customerId
        if (subscriptionId) updatePayload.stripe_subscription_id = subscriptionId

        const { data, error } = await supabase
          .from('student_profiles')
          .update(updatePayload)
          .eq('user_id', userId)
          .select('user_id')

        if (error) {
          console.error('Failed to update plan on checkout:', error)
        } else if (!data || data.length === 0) {
          console.error('checkout.session.completed: update matched 0 rows for user_id:', userId)
        } else {
          console.log('checkout.session.completed: upgraded user to pro:', userId)
        }
        break
      }

      // ── Subscription updated ──
      case 'customer.subscription.updated': {
        const subscription = event.data.object
        const customerId = subscription.customer
        const status = subscription.status

        // Map Stripe status to plan
        const plan = (status === 'active' || status === 'trialing') ? 'pro' : 'free'

        const { error } = await supabase
          .from('student_profiles')
          .update({ plan, updated_at: new Date().toISOString() })
          .eq('stripe_customer_id', customerId)

        if (error) {
          console.error('Failed to update plan on subscription.updated:', error)
        }
        break
      }

      // ── Subscription deleted ──
      case 'customer.subscription.deleted': {
        const subscription = event.data.object
        const customerId = subscription.customer

        const { error } = await supabase
          .from('student_profiles')
          .update({ plan: 'free', updated_at: new Date().toISOString() })
          .eq('stripe_customer_id', customerId)

        if (error) {
          console.error('Failed to downgrade plan on subscription.deleted:', error)
        }
        break
      }

      default:
        // Unhandled event type — no action needed
    }
  } catch (err) {
    console.error('Webhook handler error:', err)
    return NextResponse.json({ error: 'Webhook handler failed' }, { status: 500 })
  }

  return NextResponse.json({ received: true })
}
