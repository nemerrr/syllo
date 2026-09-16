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
          background: '#04040a',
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
        <div style={{
          position: 'absolute', top: -120, left: 100,
          width: 700, height: 700, borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(99,102,241,0.22) 0%, transparent 70%)',
          display: 'flex',
        }} />
        <div style={{
          position: 'absolute', bottom: -100, right: 80,
          width: 500, height: 500, borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(139,92,246,0.18) 0%, transparent 70%)',
          display: 'flex',
        }} />

        <div style={{
          width: 96, height: 96,
          background: 'linear-gradient(145deg, #6f74f2 0%, #5254e0 100%)',
          borderRadius: 24,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 32,
          boxShadow: '0 8px 40px rgba(99,102,241,0.5)',
          position: 'relative',
        }}>
          <div style={{
            position: 'absolute', top: 0, left: 0, right: 0, height: 48,
            background: 'linear-gradient(180deg, rgba(255,255,255,0.1) 0%, transparent 100%)',
            borderRadius: '24px 24px 0 0', display: 'flex',
          }} />
          <svg width="56" height="56" viewBox="0 0 24 24" fill="none">
            <path d="M17 8C17 6.1 14.8 5 12 5C9.2 5 7 6.5 7 9C7 11.5 9.5 12.2 12 12.8C14.5 13.4 17 14.2 17 16.8C17 19.4 14.8 20.5 12 20.5C9.2 20.5 7 19 7 17.2"
              stroke="white" strokeWidth="2.3" strokeLinecap="round" fill="none" />
          </svg>
        </div>

        <div style={{ fontSize: 20, fontWeight: 700, color: 'rgba(255,255,255,0.28)', letterSpacing: '0.35em', textTransform: 'uppercase', marginBottom: 22 }}>
          Syllo · Academic OS
        </div>

        <div style={{ fontSize: 76, fontWeight: 900, color: '#ffffff', textAlign: 'center', lineHeight: 1.05, letterSpacing: '-3px', maxWidth: 900, marginBottom: 10 }}>
          Stop guessing.
        </div>
        <div style={{ fontSize: 76, fontWeight: 900, color: '#818cf8', textAlign: 'center', lineHeight: 1.05, letterSpacing: '-3px', maxWidth: 900, marginBottom: 28 }}>
          Start achieving.
        </div>

        <div style={{ fontSize: 22, color: 'rgba(255,255,255,0.36)', textAlign: 'center', maxWidth: 560, lineHeight: 1.6, marginBottom: 44 }}>
          AI tutor, smart deadlines &amp; study plans for university students.
        </div>

        <div style={{ display: 'flex', gap: 12 }}>
          {['AI Tutor', 'Smart Planner', 'Quiz Generator', 'Panic Mode'].map(f => (
            <div key={f} style={{
              background: 'rgba(99,102,241,0.12)', border: '1px solid rgba(99,102,241,0.35)',
              borderRadius: 999, padding: '10px 22px', fontSize: 16, color: '#a5b4fc', fontWeight: 600, display: 'flex',
            }}>{f}</div>
          ))}
        </div>

        <div style={{ position: 'absolute', bottom: 28, fontSize: 15, color: 'rgba(255,255,255,0.15)', fontWeight: 500, display: 'flex' }}>
          syllolb.vercel.app
        </div>
      </div>
    ),
    { ...size }
  )
}
