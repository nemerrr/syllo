import { ImageResponse } from 'next/og'
import { readFile } from 'fs/promises'
import { join } from 'path'

export const runtime = 'nodejs'
export const alt = 'Syllo — Your Academic OS'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default async function Image() {
  const logoData = await readFile(join(process.cwd(), 'public', 'syllo-logo.png'))
  const logoBase64 = `data:image/png;base64,${logoData.toString('base64')}`

  return new ImageResponse(
    (
      <div
        style={{
          background: 'linear-gradient(135deg, #0a0a18 0%, #080814 50%, #06060f 100%)',
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* Background glow top-left */}
        <div style={{
          position: 'absolute', top: -200, left: -100,
          width: 700, height: 700, borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(99,102,241,0.2) 0%, transparent 65%)',
          display: 'flex',
        }} />
        {/* Background glow bottom-right */}
        <div style={{
          position: 'absolute', bottom: -150, right: -80,
          width: 600, height: 600, borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(139,92,246,0.15) 0%, transparent 65%)',
          display: 'flex',
        }} />

        {/* Main content */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0, padding: '0 80px', width: '100%', position: 'relative' }}>

          {/* Logo */}
          <div style={{
            width: 220, height: 220,
            borderRadius: 48,
            overflow: 'hidden',
            marginBottom: 40,
            boxShadow: '0 0 100px rgba(99,102,241,0.5), 0 30px 80px rgba(0,0,0,0.6)',
            display: 'flex',
          }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={logoBase64} width={220} height={220} alt="Syllo" style={{ display: 'flex' }} />
          </div>

          {/* Headline */}
          <div style={{ fontSize: 62, fontWeight: 900, color: '#ffffff', textAlign: 'center', lineHeight: 1.1, letterSpacing: '-2.5px', marginBottom: 16, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <span>Your academic life,</span>
            <span style={{ color: '#818cf8' }}>finally under control.</span>
          </div>

          {/* Subtitle */}
          <div style={{ fontSize: 22, color: 'rgba(255,255,255,0.38)', textAlign: 'center', marginBottom: 36, display: 'flex' }}>
            AI tutor · Smart planner · Quiz generator · Panic Mode
          </div>

          {/* Pills */}
          <div style={{ display: 'flex', gap: 12 }}>
            {['7 days free', 'No credit card', 'For students'].map(f => (
              <div key={f} style={{
                background: 'rgba(99,102,241,0.12)', border: '1px solid rgba(99,102,241,0.3)',
                borderRadius: 999, padding: '10px 24px',
                fontSize: 16, color: '#a5b4fc', fontWeight: 600, display: 'flex',
              }}>{f}</div>
            ))}
          </div>
        </div>

        {/* Bottom bar */}
        <div style={{
          position: 'absolute', bottom: 0, left: 0, right: 0,
          borderTop: '1px solid rgba(255,255,255,0.05)',
          padding: '14px 80px',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        }}>
          <div style={{ fontSize: 14, color: 'rgba(255,255,255,0.2)', fontWeight: 500, display: 'flex' }}>syllo.app</div>
          <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.15)', display: 'flex' }}>Academic OS for university students</div>
        </div>
      </div>
    ),
    { ...size }
  )
}
