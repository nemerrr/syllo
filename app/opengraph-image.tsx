import { ImageResponse } from 'next/og'

export const runtime = 'edge'
export const alt = 'Syllo — Your Academic OS'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default async function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          background: 'linear-gradient(135deg, #09090b 0%, #0f0f14 50%, #0d0d16 100%)',
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: '-apple-system, BlinkMacSystemFont, sans-serif',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* Glow effects */}
        <div style={{
          position: 'absolute',
          top: -100,
          left: '50%',
          transform: 'translateX(-50%)',
          width: 600,
          height: 400,
          background: 'radial-gradient(ellipse, rgba(99,102,241,0.3) 0%, transparent 70%)',
          display: 'flex',
        }} />
        <div style={{
          position: 'absolute',
          bottom: -80,
          left: 100,
          width: 300,
          height: 300,
          background: 'radial-gradient(ellipse, rgba(139,92,246,0.2) 0%, transparent 70%)',
          display: 'flex',
        }} />

        {/* Logo + name */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 20, marginBottom: 48 }}>
          <div style={{
            width: 72, height: 72,
            background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
            borderRadius: 18,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 0 40px rgba(99,102,241,0.4)',
          }}>
            <svg width="36" height="36" viewBox="0 0 32 32" fill="none">
              <path d="M8 20L16 8L24 20" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M11 17h10" stroke="white" strokeWidth="2.5" strokeLinecap="round"/>
              <circle cx="16" cy="25" r="2.5" fill="white"/>
            </svg>
          </div>
          <span style={{
            fontSize: 48, fontWeight: 800,
            color: '#ffffff',
            letterSpacing: '-2px',
          }}>
            Syllo
          </span>
        </div>

        {/* Main headline */}
        <div style={{
          fontSize: 68, fontWeight: 900,
          color: '#ffffff',
          textAlign: 'center',
          lineHeight: 1.05,
          letterSpacing: '-3px',
          maxWidth: 900,
          marginBottom: 24,
        }}>
          Your academic life,{' '}
          <span style={{
            background: 'linear-gradient(90deg, #818cf8, #a78bfa)',
            backgroundClip: 'text',
            color: 'transparent',
          }}>
            intelligently organized.
          </span>
        </div>

        {/* Subtitle */}
        <div style={{
          fontSize: 22, color: '#71717a',
          textAlign: 'center', maxWidth: 640, lineHeight: 1.6,
          marginBottom: 52,
        }}>
          AI-powered academic OS for university students.
        </div>

        {/* Feature pills */}
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
          {['AI Tutor', 'Smart Planner', 'Panic Mode', 'Quiz Generator', 'Document RAG'].map(f => (
            <div key={f} style={{
              background: 'rgba(99,102,241,0.12)',
              border: '1px solid rgba(99,102,241,0.35)',
              borderRadius: 999,
              padding: '10px 20px',
              fontSize: 16, color: '#a5b4fc', fontWeight: 600,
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
