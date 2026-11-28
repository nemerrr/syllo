import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'

export async function POST(req: Request) {
  let email: string
  try {
    const body = await req.json()
    email = body.email
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 })
  }
  if (!email) {
    return NextResponse.json({ error: 'Email is required' }, { status: 400 })
  }

  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey) {
    return NextResponse.json({ error: 'Email service not configured' }, { status: 500 })
  }

  // Determine origin from request headers
  const origin = new URL(req.url).origin

  const supabase = createServiceClient()

  // Generate a recovery link via Supabase admin API
  const { data, error } = await supabase.auth.admin.generateLink({
    type: 'recovery',
    email,
    options: {
      redirectTo: `${origin}/api/auth/callback?next=/reset-password`,
    },
  })

  if (error) {
    // Don't reveal whether the email exists — always show success to the user
    console.error('generateLink error:', error.message)
    return NextResponse.json({ success: true })
  }

  // Extract the hashed token from the generated link
  const linkUrl = new URL(data.properties.action_link)
  const token = linkUrl.searchParams.get('token')
  const type = linkUrl.searchParams.get('type') || 'recovery'

  // Build the verification link that goes through Supabase
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
  const redirectTo = encodeURIComponent(`${origin}/api/auth/callback?next=/reset-password`)
  const resetLink = `${supabaseUrl}/auth/v1/verify?token=${token}&type=${type}&redirect_to=${redirectTo}`

  // Send the email via Resend
  const html = `
<div style="background:#09090b;padding:40px 20px;font-family:-apple-system,BlinkMacSystemFont,'Inter',sans-serif;">
  <div style="max-width:520px;margin:0 auto;">
    <div style="text-align:center;margin-bottom:32px;">
      <div style="display:inline-flex;align-items:center;gap:10px;">
        <img src="https://www.syllolb.com/syllo-logo.png" alt="Syllo" width="36" height="36" style="border-radius:10px;" />
        <span style="font-size:22px;font-weight:900;color:#ffffff;letter-spacing:-0.5px;">Syllo</span>
      </div>
    </div>
    <div style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);border-radius:20px;padding:40px;">
      <h2 style="color:#ffffff;font-size:20px;font-weight:800;margin:0 0 12px;">Reset your password</h2>
      <p style="color:rgba(255,255,255,0.5);font-size:14px;line-height:1.7;margin:0 0 28px;">
        We received a request to reset your password. Click the button below to choose a new one. This link expires in 1 hour.
      </p>
      <div style="text-align:center;margin-bottom:28px;">
        <a href="${resetLink}" style="display:inline-block;background:linear-gradient(180deg,#6f74f2 0%,#5254e0 100%);color:#ffffff;font-weight:700;font-size:14px;padding:14px 36px;border-radius:12px;text-decoration:none;box-shadow:0 2px 20px rgba(99,102,241,0.35);">
          Reset Password
        </a>
      </div>
      <p style="color:rgba(255,255,255,0.3);font-size:12px;line-height:1.6;margin:0;">
        If you didn't request this, you can safely ignore this email. Your password won't change.
      </p>
    </div>
    <p style="text-align:center;color:rgba(255,255,255,0.12);font-size:11px;margin-top:24px;">
      &copy; 2026 Syllo &middot; Study smarter. Stress less.
    </p>
  </div>
</div>`

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: 'Syllo <habib@syllolb.com>',
        to: [email],
        subject: 'Reset your Syllo password',
        reply_to: 'habibnemer01@gmail.com',
        html,
      }),
    })

    if (!res.ok) {
      const err = await res.text()
      console.error('Resend error:', err)
      // Still return success — don't leak email existence
      return NextResponse.json({ success: true })
    }

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('Send email failed:', err)
    return NextResponse.json({ success: true })
  }
}
