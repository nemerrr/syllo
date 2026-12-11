import { NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'

export const runtime = 'nodejs'

export async function POST(req: Request) {
  // Auth check — only allow calls from authenticated users (their own signup)
  const supabase = createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  let email: string, name: string | undefined
  try {
    const body = await req.json()
    email = body.email
    name = body.name
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 })
  }
  if (!email) return NextResponse.json({ error: 'Email required' }, { status: 400 })

  // Only allow sending to the authenticated user's own email
  if (email !== user.email) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const displayName = name || email.split('@')[0]
  const appUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.syllolb.com'

  const html = `
<div style="background:#f4f4f7;padding:40px 20px;font-family:-apple-system,BlinkMacSystemFont,'Inter','Segoe UI',Roboto,sans-serif;">
  <div style="max-width:520px;margin:0 auto;">
    <div style="text-align:center;margin-bottom:28px;">
      <img src="https://www.syllolb.com/syllo-logo.png" alt="Syllo" width="40" height="40" style="border-radius:10px;vertical-align:middle;" />
      <span style="font-size:22px;font-weight:900;color:#1a1a2e;letter-spacing:-0.5px;vertical-align:middle;margin-left:8px;">Syllo</span>
    </div>

    <div style="background:#ffffff;border:1px solid #e5e5ea;border-radius:16px;padding:40px 32px;text-align:center;box-shadow:0 1px 3px rgba(0,0,0,0.06);">
      <div style="font-size:48px;margin-bottom:16px;">&#127891;</div>
      <h1 style="color:#1a1a2e;font-size:26px;font-weight:900;margin:0 0 10px;letter-spacing:-0.5px;">
        Welcome to Syllo, ${displayName}!
      </h1>
      <p style="color:#6b7280;font-size:15px;line-height:1.7;margin:0 0 8px;">
        Your academic OS is ready. Here&rsquo;s what you can do:
      </p>
      <div style="text-align:left;margin:24px 0;background:#f9fafb;border:1px solid #f0f0f5;border-radius:12px;padding:20px;">
        <table cellpadding="0" cellspacing="0" border="0" width="100%">
          <tr><td style="padding-bottom:12px;vertical-align:top;width:30px;font-size:18px;">&#128218;</td><td style="padding-bottom:12px;color:#4b5563;font-size:14px;line-height:1.5;"><strong style="color:#1a1a2e;">Add your courses</strong><br/>Upload syllabi, set exam dates, track assignments</td></tr>
          <tr><td style="padding-bottom:12px;vertical-align:top;width:30px;font-size:18px;">&#129302;</td><td style="padding-bottom:12px;color:#4b5563;font-size:14px;line-height:1.5;"><strong style="color:#1a1a2e;">Ask your AI Tutor</strong><br/>Get answers from your own course materials</td></tr>
          <tr><td style="vertical-align:top;width:30px;font-size:18px;">&#9889;</td><td style="color:#4b5563;font-size:14px;line-height:1.5;"><strong style="color:#1a1a2e;">Generate revision sheets</strong><br/>AI-powered study guides for every exam</td></tr>
        </table>
      </div>
      <a href="${appUrl}/dashboard" style="display:inline-block;background:#6366f1;color:#ffffff;text-decoration:none;font-size:15px;font-weight:700;padding:15px 40px;border-radius:12px;">
        Go to my dashboard &rarr;
      </a>
      <p style="color:#d1d5db;font-size:12px;margin:28px 0 0;line-height:1.6;">
        You&rsquo;re receiving this because you signed up at Syllo.
      </p>
    </div>

    <p style="text-align:center;color:#9ca3af;font-size:12px;margin-top:24px;">
      &copy; 2026 Syllo &middot; Your academic life, intelligently organized.
    </p>
  </div>
</div>`

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM || 'Syllo <onboarding@resend.dev>',
        to: [email],
        subject: `Welcome to Syllo 🎓 — You're all set!`,
        html,
      }),
    })

    if (!res.ok) {
      const err = await res.text()
      return NextResponse.json({ error: err }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Failed to send email' }, { status: 500 })
  }
}
