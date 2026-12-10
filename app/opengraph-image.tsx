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
          background: 'radial-gradient(circle, rgba(99,102,241,0.22) 0%, transparent 65%)',
          display: 'flex',
        }} />
        <div style={{
          position: 'absolute', bottom: -150, right: -80,
          width: 600, height: 600, borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(139,92,246,0.18) 0%, transparent 65%)',
          display: 'flex',
        }} />

        {/* Main content */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 32, position: 'relative' }}>
          {/* Logo mark */}
          <div style={{
            width: 120, height: 120, borderRadius: 32,
            background: '#6366f1',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 0 80px rgba(99,102,241,0.5), 0 20px 60px rgba(0,0,0,0.5)',
          }}>
            <div style={{ fontSize: 52, fontWeight: 900, color: '#ffffff', letterSpacing: '-2px', display: 'flex' }}>
              syllo
            </div>
          </div>

          {/* Title */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
            <div style={{ fontSize: 56, fontWeight: 900, letterSpacing: '-2.5px', display: 'flex', gap: 16 }}>
              <span style={{ color: '#ffffff' }}>Study smarter.</span>
              <span style={{ color: '#818cf8' }}>Stress less.</span>
            </div>
            <div style={{ fontSize: 22, color: 'rgba(255,255,255,0.45)', display: 'flex' }}>
              AI academic assistant for university students
            </div>
          </div>

          {/* Feature pills */}
          <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
            {['AI Tutor', 'Smart Planner', 'Quiz Generator', 'Panic Mode'].map(f => (
              <div key={f} style={{
                background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: 12, padding: '10px 20px',
                fontSize: 16, color: 'rgba(255,255,255,0.5)', fontWeight: 600, display: 'flex',
              }}>{f}</div>
            ))}
          </div>
        </div>

        {/* Bottom bar */}
        <div style={{
          position: 'absolute', bottom: 0, left: 0, right: 0,
          borderTop: '1px solid rgba(255,255,255,0.05)',
          padding: '16px 80px',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        }}>
          <div style={{ fontSize: 15, color: 'rgba(255,255,255,0.25)', fontWeight: 600, display: 'flex' }}>syllolb.com</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#22c55e', display: 'flex' }} />
            <div style={{ fontSize: 14, color: 'rgba(255,255,255,0.25)', display: 'flex' }}>Free · No credit card required</div>
          </div>
        </div>
      </div>
    ),
    { ...size }
  )
}
