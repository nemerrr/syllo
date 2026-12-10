import { NextResponse } from 'next/server'
import { getAdminUser } from '@/lib/admin-auth'
import { createServiceClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

export async function GET() {
  const user = await getAdminUser()
  if (!user) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const svc = createServiceClient()

  // Get all users with profiles
  const { data: profiles } = await svc
    .from('student_profiles')
    .select('user_id, full_name')
    .order('created_at', { ascending: false })

  if (!profiles?.length) return NextResponse.json({ users: [] })

  // Get emails from auth
  const { data: { users: authUsers } } = await svc.auth.admin.listUsers({ perPage: 1000 })
  const emailMap = new Map(authUsers.map(u => [u.id, u.email]))

  const users = profiles.map(p => ({
    id: p.user_id,
    name: p.full_name || 'Student',
    email: emailMap.get(p.user_id) || null,
  })).filter(u => u.email)

  return NextResponse.json({ users })
}

export async function POST(req: Request) {
  const user = await getAdminUser()
  if (!user) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey) return NextResponse.json({ error: 'RESEND_API_KEY not configured' }, { status: 500 })

  let subject: string, users: Array<{ name: string; email: string }>
  try {
    const body = await req.json()
    subject = body.subject
    users = body.users
  } catch {
    return NextResponse.json({ error: 'Invalid body' }, { status: 400 })
  }

  if (!subject || !users?.length) {
    return NextResponse.json({ error: 'Missing subject or users' }, { status: 400 })
  }

  const results: Array<{ email: string; ok: boolean; error?: string }> = []

  for (const u of users) {
    const firstName = u.name?.split(' ')[0] || 'there'

    const html = `
<div style="background:#09090b;padding:40px 20px;font-family:-apple-system,BlinkMacSystemFont,'Inter','Segoe UI',Roboto,sans-serif;">
  <div style="max-width:520px;margin:0 auto;">
    <div style="text-align:center;margin-bottom:32px;">
      <div style="display:inline-flex;align-items:center;gap:10px;">
        <img src="https://www.syllolb.com/syllo-logo.png" alt="Syllo" width="36" height="36" style="border-radius:10px;" />
        <span style="font-size:22px;font-weight:900;color:#ffffff;letter-spacing:-0.5px;">Syllo</span>
      </div>
    </div>
    <div style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);border-radius:20px;padding:40px 32px;">
      <p style="color:#ffffff;font-size:16px;font-weight:400;line-height:1.8;margin:0 0 20px;">
        Hi ${firstName},
      </p>
      <p style="color:rgba(255,255,255,0.65);font-size:14px;line-height:1.8;margin:0 0 20px;">
        Thank you for testing Syllo early. You&rsquo;ve been using it before almost anyone else, so your opinion counts more than anyone&rsquo;s right now.
      </p>
      <p style="color:rgba(255,255,255,0.65);font-size:14px;line-height:1.8;margin:0 0 16px;">
        Before we launch officially, I&rsquo;d love your honest answers to three quick questions:
      </p>
      <div style="background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.06);border-radius:12px;padding:20px 24px;margin:0 0 20px;">
        <table cellpadding="0" cellspacing="0" border="0" width="100%">
          <tr>
            <td style="color:#818cf8;font-weight:800;font-size:14px;padding-right:12px;vertical-align:top;width:24px;">1.</td>
            <td style="color:rgba(255,255,255,0.8);font-size:14px;line-height:1.6;padding-bottom:12px;font-weight:600;">What&rsquo;s the one thing in Syllo you actually found useful?</td>
          </tr>
          <tr>
            <td style="color:#818cf8;font-weight:800;font-size:14px;padding-right:12px;vertical-align:top;">2.</td>
            <td style="color:rgba(255,255,255,0.8);font-size:14px;line-height:1.6;padding-bottom:12px;font-weight:600;">What confused you or felt unnecessary?</td>
          </tr>
          <tr>
            <td style="color:#818cf8;font-weight:800;font-size:14px;padding-right:12px;vertical-align:top;">3.</td>
            <td style="color:rgba(255,255,255,0.8);font-size:14px;line-height:1.6;font-weight:600;">Would you recommend it to a student? Why or why not?</td>
          </tr>
        </table>
      </div>
      <p style="color:rgba(255,255,255,0.65);font-size:14px;line-height:1.8;margin:0 0 20px;">
        Just reply to this email &mdash; short answers are perfect.
      </p>
      <div style="background:rgba(99,102,241,0.08);border:1px solid rgba(99,102,241,0.15);border-radius:12px;padding:16px 20px;margin:0 0 24px;">
        <p style="color:#818cf8;font-size:13px;font-weight:700;margin:0 0 6px;">Also new: Live Solve</p>
        <p style="color:rgba(255,255,255,0.55);font-size:13px;line-height:1.6;margin:0;">
          Type a question or snap a photo and Syllo solves it step by step, with a Teaching Mode that explains the reasoning. I&rsquo;d love to hear what you think of it too.
        </p>
      </div>
      <p style="color:rgba(255,255,255,0.65);font-size:14px;line-height:1.8;margin:0 0 4px;">
        Thank you,
      </p>
      <p style="color:#ffffff;font-size:14px;font-weight:700;margin:0;">
        Habib
      </p>
      <p style="color:rgba(255,255,255,0.35);font-size:13px;margin:2px 0 0;">
        Founder, Syllo
      </p>
      <a href="https://www.syllolb.com" style="color:#818cf8;font-size:13px;text-decoration:none;">www.syllolb.com</a>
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
          from: 'Habib from Syllo <habib@syllolb.com>',
          to: [u.email],
          subject,
          reply_to: 'habibnemer01@gmail.com',
          html,
        }),
      })

      if (!res.ok) {
        const err = await res.text()
        results.push({ email: u.email, ok: false, error: err })
      } else {
        results.push({ email: u.email, ok: true })
      }
    } catch (err) {
      results.push({ email: u.email, ok: false, error: String(err) })
    }

    // Small delay to avoid rate limiting
    await new Promise(r => setTimeout(r, 200))
  }

  const sent = results.filter(r => r.ok).length
  const failed = results.filter(r => !r.ok)

  return NextResponse.json({ sent, total: users.length, failed })
}
