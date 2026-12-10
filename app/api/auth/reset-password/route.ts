import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { rateLimit } from '@/lib/ratelimit'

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

  // Rate limit by email to prevent spam (3 resets per minute per email)
  if (!rateLimit(email, 'reset-password', 3, 60_000)) {
    return NextResponse.json({ success: true }) // Don't reveal rate limiting
  }

  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey) {
    return NextResponse.json({ error: 'Email service not configured' }, { status: 500 })
  }

  const origin = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.syllolb.com'
  const supabase = createServiceClient()

  // Generate a recovery link via Supabase admin API
  const { data, error } = await supabase.auth.admin.generateLink({
    type: 'recovery',
    email,
  })

  if (error) {
    console.error('generateLink error:', error.message)
    // Don't reveal whether the email exists
    return NextResponse.json({ success: true })
  }

  // Extract the token hash from the generated link
  const linkUrl = new URL(data.properties.action_link)
  const tokenHash = linkUrl.searchParams.get('token')
  const type = linkUrl.searchParams.get('type') || 'recovery'

  // Link goes directly to our reset-password page with the token
  // The page will verify the token client-side — no redirect config needed
  const resetLink = `${origin}/reset-password?token_hash=${tokenHash}&type=${type}`

  const html = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head>
<body style="margin:0;padding:0;background:#f6f6f9;font-family:-apple-system,BlinkMacSystemFont,'Inter','Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
<div style="max-width:520px;margin:0 auto;padding:40px 20px;">
  <div style="text-align:center;margin-bottom:32px;">
    <img src="https://www.syllolb.com/syllo-logo.png" alt="Syllo" width="40" height="40" style="border-radius:12px;" />
    <div style="font-size:20px;font-weight:900;color:#1a1a2e;letter-spacing:-0.5px;margin-top:8px;">Syllo</div>
  </div>
  <div style="background:#ffffff;border-radius:16px;padding:40px 36px;box-shadow:0 1px 4px rgba(0,0,0,0.06);border:1px solid #ebebf0;">
    <h2 style="color:#1a1a2e;font-size:22px;font-weight:800;margin:0 0 12px;">Reset your password</h2>
    <p style="color:#6b7280;font-size:15px;line-height:1.75;margin:0 0 28px;">
      We received a request to reset your password. Click the button below to choose a new one. This link expires in 1 hour.
    </p>
    <div style="text-align:center;margin-bottom:28px;">
      <a href="${resetLink}" style="display:inline-block;background:#6366f1;color:#ffffff;font-weight:700;font-size:14px;padding:14px 36px;border-radius:10px;text-decoration:none;box-shadow:0 2px 8px rgba(99,102,241,0.25);">
        Reset Password &rarr;
      </a>
    </div>
    <p style="color:#9ca3af;font-size:12px;line-height:1.6;margin:0;">
      If you didn&rsquo;t request this, you can safely ignore this email. Your password won&rsquo;t change.
    </p>
  </div>
  <p style="text-align:center;color:#c4c4cc;font-size:11px;margin-top:24px;">
    &copy; 2026 Syllo &middot; Study smarter, stress less.
  </p>
</div>
</body>
</html>`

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
    }

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('Send email failed:', err)
    return NextResponse.json({ success: true })
  }
}
