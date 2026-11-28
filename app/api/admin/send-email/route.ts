import { NextResponse } from 'next/server'
import { getAdminUser } from '@/lib/admin-auth'

export const dynamic = 'force-dynamic'

export async function POST(req: Request) {
  const user = await getAdminUser()
  if (!user) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  let to: string | string[], subject: string, message: string
  try {
    const body = await req.json()
    to = body.to
    subject = body.subject
    message = body.message
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 })
  }
  if (!to || !subject || !message) {
    return NextResponse.json({ error: 'Missing fields' }, { status: 400 })
  }

  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey) {
    return NextResponse.json({ error: 'RESEND_API_KEY not configured' }, { status: 500 })
  }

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
      <p style="color:rgba(255,255,255,0.7);font-size:15px;line-height:1.8;margin:0;white-space:pre-line;">${message.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</p>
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
        to: Array.isArray(to) ? to : [to],
        subject,
        reply_to: 'habibnemer01@gmail.com',
        html,
      }),
    })

    if (!res.ok) {
      const err = await res.text()
      return NextResponse.json({ error: err }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Failed to send' }, { status: 500 })
  }
}
