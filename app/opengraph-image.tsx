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
        {/* Background glow top-left */}
        <div style={{
          position: 'absolute', top: -200, left: -100,
          width: 700, height: 700, borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(99,102,241,0.18) 0%, transparent 65%)',
          display: 'flex',
        }} />
        {/* Background glow bottom-right */}
        <div style={{
          position: 'absolute', bottom: -150, right: -80,
          width: 600, height: 600, borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(139,92,246,0.14) 0%, transparent 65%)',
          display: 'flex',
        }} />
        {/* Subtle grid */}
        <div style={{
          position: 'absolute', inset: 0,
          backgroundImage: 'linear-gradient(rgba(99,102,241,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(99,102,241,0.04) 1px, transparent 1px)',
          backgroundSize: '60px 60px',
          display: 'flex',
        }} />

        {/* Main content — two columns */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 80, padding: '0 80px', width: '100%', position: 'relative' }}>

          {/* LEFT: Logo + wordmark */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 20, flexShrink: 0 }}>
            {/* Icon */}
            <div style={{
              width: 160, height: 160,
              background: 'linear-gradient(145deg, #6366f1 0%, #4338ca 100%)',
              borderRadius: 36,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 0 80px rgba(99,102,241,0.5), 0 20px 60px rgba(0,0,0,0.5)',
              position: 'relative',
            }}>
              {/* Inner top highlight */}
              <div style={{
                position: 'absolute', top: 0, left: 0, right: 0, height: 80,
                background: 'linear-gradient(180deg, rgba(255,255,255,0.12) 0%, transparent 100%)',
                borderRadius: '36px 36px 0 0', display: 'flex',
              }} />
              <svg width="90" height="90" viewBox="0 0 24 24" fill="none">
                <path
                  d="M17 8C17 6.1 14.8 5 12 5C9.2 5 7 6.5 7 9C7 11.5 9.5 12.2 12 12.8C14.5 13.4 17 14.2 17 16.8C17 19.4 14.8 20.5 12 20.5C9.2 20.5 7 19 7 17.2"
                  stroke="white"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  fill="none"
                />
              </svg>
            </div>
            {/* Wordmark */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
              <div style={{ fontSize: 42, fontWeight: 900, color: '#ffffff', letterSpacing: '-1px' }}>Syllo</div>
              <div style={{ fontSize: 14, fontWeight: 700, color: 'rgba(255,255,255,0.3)', letterSpacing: '3px', textTransform: 'uppercase' }}>Academic OS</div>
            </div>
          </div>

          {/* Vertical divider */}
          <div style={{
            width: 1, height: 280, flexShrink: 0,
            background: 'linear-gradient(180deg, transparent, rgba(99,102,241,0.4), transparent)',
            display: 'flex',
          }} />

          {/* RIGHT: Headline + features */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 0, flex: 1 }}>
            {/* Badge */}
            <div style={{
              display: 'flex', alignItems: 'center', gap: 8,
              background: 'rgba(99,102,241,0.12)', border: '1px solid rgba(99,102,241,0.3)',
              borderRadius: 999, padding: '8px 20px', marginBottom: 24, alignSelf: 'flex-start',
            }}>
              <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#6366f1', display: 'flex' }} />
              <div style={{ fontSize: 15, fontWeight: 700, color: '#a5b4fc' }}>7 days free · No card required</div>
            </div>

            {/* Headline */}
            <div style={{ fontSize: 58, fontWeight: 900, color: '#ffffff', lineHeight: 1.08, letterSpacing: '-2.5px', marginBottom: 20, display: 'flex', flexDirection: 'column' }}>
              <span>Your academic life,</span>
              <span style={{ color: '#818cf8' }}>finally under control.</span>
            </div>

            {/* Subtitle */}
            <div style={{ fontSize: 20, color: 'rgba(255,255,255,0.4)', lineHeight: 1.5, marginBottom: 32 }}>
              AI tutor · Smart planner · Quiz generator · Panic Mode
            </div>

            {/* Feature pills */}
            <div style={{ display: 'flex', gap: 10 }}>
              {['AI Tutor', 'Deadlines', 'Study Plans', 'Progress'].map(f => (
                <div key={f} style={{
                  background: 'rgba(255,255,255,0.04)',
                  border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: 10, padding: '10px 18px',
                  fontSize: 15, color: 'rgba(255,255,255,0.5)', fontWeight: 600,
                  display: 'flex',
                }}>{f}</div>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom URL bar */}
        <div style={{
          position: 'absolute', bottom: 0, left: 0, right: 0,
          borderTop: '1px solid rgba(255,255,255,0.05)',
          padding: '14px 80px',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        }}>
          <div style={{ fontSize: 14, color: 'rgba(255,255,255,0.18)', fontWeight: 500, display: 'flex' }}>
            syllo.app
          </div>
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
