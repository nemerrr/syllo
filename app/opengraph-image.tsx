import { ImageResponse } from 'next/og'

export const runtime = 'edge'
export const alt = 'Acadex — Your Academic OS'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default async function Image() {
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
          fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
          position: 'relative',
        }}
      >
        {/* Background grid */}
        <div style={{
          position: 'absolute', inset: 0,
          backgroundImage: 'radial-gradient(circle at 25% 25%, rgba(99,102,241,0.15) 0%, transparent 50%), radial-gradient(circle at 75% 75%, rgba(139,92,246,0.1) 0%, transparent 50%)',
          display: 'flex',
        }} />

        {/* Logo */}
        <div style={{
          display: 'flex', alignItems: 'center', gap: 16, marginBottom: 40,
        }}>
          <div style={{
            width: 56, height: 56, background: '#6366f1', borderRadius: 14,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
              <path d="M22 10v6M2 10l10-5 10 5-10 5-10-5z" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          <span style={{ fontSize: 32, fontWeight: 800, color: '#fafafa', letterSpacing: '-1px' }}>
            Acadex
          </span>
        </div>

        {/* Headline */}
        <div style={{
          fontSize: 64, fontWeight: 900, color: '#fafafa',
          textAlign: 'center', lineHeight: 1.05, letterSpacing: '-2px',
          maxWidth: 900, marginBottom: 24,
        }}>
          Your university.{' '}
          <span style={{ color: '#818cf8' }}>Finally under control.</span>
        </div>

        {/* Subtitle */}
        <div style={{
          fontSize: 22, color: '#71717a', textAlign: 'center',
          maxWidth: 680, lineHeight: 1.5,
        }}>
          AI-powered academic OS — deadlines, study plans, and course materials in one place.
        </div>

        {/* Feature pills */}
        <div style={{ display: 'flex', gap: 12, marginTop: 48 }}>
          {['AI Tutor', 'Smart Planner', 'Panic Mode', 'Document RAG', 'Quiz Generator'].map(f => (
            <div key={f} style={{
              background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.3)',
              borderRadius: 999, paddingLeft: 16, paddingRight: 16, paddingTop: 8, paddingBottom: 8,
              fontSize: 14, color: '#a5b4fc', fontWeight: 600,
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
