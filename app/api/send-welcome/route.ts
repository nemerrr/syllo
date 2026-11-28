import { NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'

export const runtime = 'edge'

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
<div style="background:#09090b;padding:40px 20px;font-family:-apple-system,BlinkMacSystemFont,'Inter',sans-serif;">
  <div style="max-width:520px;margin:0 auto;">
    <div style="text-align:center;margin-bottom:32px;">
      <div style="display:inline-flex;align-items:center;gap:10px;">
        <div style="width:36px;height:36px;background:#6366f1;border-radius:10px;display:inline-flex;align-items:center;justify-content:center;">
          <svg width="18" height="18" viewBox="0 0 32 32" fill="none"><path d="M8 20L16 8L24 20" stroke="white" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M11 17h10" stroke="white" stroke-width="3" stroke-linecap="round"/><circle cx="16" cy="25" r="2.5" fill="white"/></svg>
        </div>
        <span style="font-size:22px;font-weight:900;color:#ffffff;letter-spacing:-0.5px;">Syllo</span>
      </div>
    </div>

    <div style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);border-radius:20px;padding:40px;text-align:center;">
      <div style="font-size:48px;margin-bottom:16px;">🎓</div>
      <h1 style="color:#ffffff;font-size:26px;font-weight:900;margin:0 0 10px;letter-spacing:-0.5px;">
        Welcome to Syllo, ${displayName}!
      </h1>
      <p style="color:rgba(255,255,255,0.5);font-size:15px;line-height:1.7;margin:0 0 8px;">
        Your academic OS is ready. Here's what you can do:
      </p>
      <div style="text-align:left;margin:24px 0;background:rgba(255,255,255,0.03);border-radius:12px;padding:20px;">
        <div style="display:flex;gap:12px;margin-bottom:12px;">
          <span style="font-size:18px;">📚</span>
          <span style="color:rgba(255,255,255,0.6);font-size:14px;line-height:1.5;"><strong style="color:#ffffff;">Add your courses</strong><br/>Upload syllabi, set exam dates, track assignments</span>
        </div>
        <div style="display:flex;gap:12px;margin-bottom:12px;">
          <span style="font-size:18px;">🤖</span>
          <span style="color:rgba(255,255,255,0.6);font-size:14px;line-height:1.5;"><strong style="color:#ffffff;">Ask your AI Tutor</strong><br/>Get answers from your own course materials</span>
        </div>
        <div style="display:flex;gap:12px;">
          <span style="font-size:18px;">⚡</span>
          <span style="color:rgba(255,255,255,0.6);font-size:14px;line-height:1.5;"><strong style="color:#ffffff;">Generate revision sheets</strong><br/>AI-powered study guides for every exam</span>
        </div>
      </div>
      <a href="${appUrl}/dashboard" style="display:inline-block;background:#6366f1;color:#ffffff;text-decoration:none;font-size:15px;font-weight:700;padding:15px 40px;border-radius:12px;">
        Go to my dashboard →
      </a>
      <p style="color:rgba(255,255,255,0.15);font-size:12px;margin:28px 0 0;line-height:1.6;">
        You're receiving this because you signed up at Syllo.
      </p>
    </div>

    <p style="text-align:center;color:rgba(255,255,255,0.15);font-size:12px;margin-top:24px;">
      © 2026 Syllo · Your academic life, intelligently organized.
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
        from: 'Syllo <onboarding@resend.dev>',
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
