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
          background: '#09090b',
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: 'sans-serif',
          position: 'relative',
        }}
      >
        {/* Top glow */}
        <div style={{
          position: 'absolute',
          top: -80,
          left: 300,
          width: 600,
          height: 400,
          borderRadius: '50%',
          background: 'rgba(99,102,241,0.25)',
          display: 'flex',
        }} />
        {/* Bottom glow */}
        <div style={{
          position: 'absolute',
          bottom: -80,
          right: 200,
          width: 400,
          height: 400,
          borderRadius: '50%',
          background: 'rgba(139,92,246,0.15)',
          display: 'flex',
        }} />

        {/* Logo + wordmark */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 20, marginBottom: 48 }}>
          <div style={{
            width: 80,
            height: 80,
            background: '#6366f1',
            borderRadius: 20,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
            <svg width="44" height="44" viewBox="0 0 32 32" fill="none">
              <path d="M8 20L16 8L24 20" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M11 17h10" stroke="white" strokeWidth="2.5" strokeLinecap="round"/>
              <circle cx="16" cy="25" r="2.5" fill="white"/>
            </svg>
          </div>
          <span style={{ fontSize: 52, fontWeight: 900, color: '#ffffff', letterSpacing: '-2px' }}>
            Syllo
          </span>
        </div>

        {/* Headline */}
        <div style={{
          fontSize: 64,
          fontWeight: 900,
          color: '#ffffff',
          textAlign: 'center',
          lineHeight: 1.1,
          letterSpacing: '-2px',
          maxWidth: 880,
          marginBottom: 20,
        }}>
          Your Academic OS
        </div>

        {/* Subtitle */}
        <div style={{
          fontSize: 26,
          color: '#71717a',
          textAlign: 'center',
          maxWidth: 620,
          lineHeight: 1.5,
          marginBottom: 52,
        }}>
          AI-powered study plans, deadlines &amp; tutor — all in one place.
        </div>

        {/* Pills */}
        <div style={{ display: 'flex', gap: 14 }}>
          {['AI Tutor', 'Smart Planner', 'Panic Mode'].map(f => (
            <div key={f} style={{
              background: 'rgba(99,102,241,0.15)',
              border: '1.5px solid rgba(99,102,241,0.4)',
              borderRadius: 999,
              padding: '12px 24px',
              fontSize: 18,
              color: '#a5b4fc',
              fontWeight: 700,
              display: 'flex',
            }}>
              {f}
            </div>
          ))}
        </div>
      </div>
    ),
    { ...size }
  )
}
