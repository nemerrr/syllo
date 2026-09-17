import { ImageResponse } from 'next/og'

export const runtime = 'edge'
export const alt = 'Syllo — Your Academic OS'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default function Image() {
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
        {/* Background glows */}
        <div style={{
          position: 'absolute', top: -200, left: -100,
          width: 700, height: 700, borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(99,102,241,0.2) 0%, transparent 65%)',
          display: 'flex',
        }} />
        <div style={{
          position: 'absolute', bottom: -150, right: -80,
          width: 600, height: 600, borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(139,92,246,0.16) 0%, transparent 65%)',
          display: 'flex',
        }} />
        <div style={{
          position: 'absolute', inset: 0,
          backgroundImage: 'linear-gradient(rgba(99,102,241,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(99,102,241,0.04) 1px, transparent 1px)',
          backgroundSize: '60px 60px',
          display: 'flex',
        }} />

        {/* Main content */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 80, padding: '0 80px', width: '100%', position: 'relative' }}>

          {/* LEFT: Logo box */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 20, flexShrink: 0 }}>
            <div style={{
              width: 200, height: 200,
              background: 'linear-gradient(145deg, #6366f1 0%, #4338ca 100%)',
              borderRadius: 44,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 0 100px rgba(99,102,241,0.55), 0 24px 64px rgba(0,0,0,0.6)',
              position: 'relative',
            }}>
              <div style={{
                position: 'absolute', top: 0, left: 0, right: 0, height: 100,
                background: 'linear-gradient(180deg, rgba(255,255,255,0.12) 0%, transparent 100%)',
                borderRadius: '44px 44px 0 0', display: 'flex',
              }} />
              {/* syllo text in SVG */}
              <div style={{
                fontSize: 56, fontWeight: 900, color: 'white',
                letterSpacing: '-2px', display: 'flex',
              }}>syllo</div>
            </div>
            <div style={{ fontSize: 13, fontWeight: 700, color: 'rgba(255,255,255,0.3)', letterSpacing: '3px', textTransform: 'uppercase', display: 'flex' }}>
              Academic OS
            </div>
          </div>

          {/* Divider */}
          <div style={{
            width: 1, height: 260, flexShrink: 0,
            background: 'linear-gradient(180deg, transparent, rgba(99,102,241,0.4), transparent)',
            display: 'flex',
          }} />

          {/* RIGHT: Headline */}
          <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
            <div style={{
              display: 'flex', alignItems: 'center', gap: 8,
              background: 'rgba(99,102,241,0.12)', border: '1px solid rgba(99,102,241,0.3)',
              borderRadius: 999, padding: '8px 20px', marginBottom: 28, alignSelf: 'flex-start',
            }}>
              <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#6366f1', display: 'flex' }} />
              <div style={{ fontSize: 15, fontWeight: 700, color: '#a5b4fc' }}>7 days free · No card required</div>
            </div>

            <div style={{ fontSize: 58, fontWeight: 900, lineHeight: 1.08, letterSpacing: '-2.5px', marginBottom: 20, display: 'flex', flexDirection: 'column' }}>
              <span style={{ color: '#ffffff' }}>Your academic life,</span>
              <span style={{ color: '#818cf8' }}>finally under control.</span>
            </div>

            <div style={{ fontSize: 20, color: 'rgba(255,255,255,0.38)', lineHeight: 1.5, marginBottom: 32, display: 'flex' }}>
              AI tutor · Smart planner · Quiz generator · Panic Mode
            </div>

            <div style={{ display: 'flex', gap: 10 }}>
              {['AI Tutor', 'Deadlines', 'Study Plans', 'Progress'].map(f => (
                <div key={f} style={{
                  background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: 10, padding: '10px 18px',
                  fontSize: 15, color: 'rgba(255,255,255,0.5)', fontWeight: 600, display: 'flex',
                }}>{f}</div>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div style={{
          position: 'absolute', bottom: 0, left: 0, right: 0,
          borderTop: '1px solid rgba(255,255,255,0.05)',
          padding: '14px 80px',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        }}>
          <div style={{ fontSize: 14, color: 'rgba(255,255,255,0.18)', fontWeight: 500, display: 'flex' }}>syllo.app</div>
          <div style={{ display: 'flex', gap: 24 }}>
            {['For university students', 'AI-powered', 'Private & secure'].map(t => (
              <div key={t} style={{ fontSize: 13, color: 'rgba(255,255,255,0.15)', display: 'flex' }}>{t}</div>
            ))}
          </div>
        </div>
      </div>
    ),
    { ...size }
  )
}
