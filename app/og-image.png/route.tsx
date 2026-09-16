import { ImageResponse } from 'next/og'

export const runtime = 'edge'

export async function GET() {
  return new ImageResponse(
    (
      <div
        style={{
          background: '#030305',
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: '-apple-system, BlinkMacSystemFont, sans-serif',
          position: 'relative',
        }}
      >
        {/* Glow background */}
        <div
          style={{
            position: 'absolute',
            top: -100,
            left: '50%',
            width: 600,
            height: 600,
            borderRadius: '50%',
            background: 'rgba(99,102,241,0.15)',
            filter: 'blur(80px)',
            transform: 'translateX(-50%)',
          }}
        />

        {/* Logo */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 16,
            marginBottom: 40,
          }}
        >
          <div
            style={{
              width: 64,
              height: 64,
              background: '#6366f1',
              borderRadius: 16,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
              <path d="M8 20L16 8L24 20" stroke="white" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M11 17h10" stroke="white" strokeWidth="3" strokeLinecap="round"/>
              <circle cx="16" cy="25" r="2.5" fill="white"/>
            </svg>
          </div>
          <span style={{ color: '#ffffff', fontSize: 48, fontWeight: 900, letterSpacing: -1 }}>
            Syllo
          </span>
        </div>

        {/* Tagline */}
        <h1
          style={{
            color: '#ffffff',
            fontSize: 56,
            fontWeight: 900,
            textAlign: 'center',
            margin: '0 0 16px',
            letterSpacing: -2,
            lineHeight: 1.1,
          }}
        >
          Your Academic OS
        </h1>
        <p
          style={{
            color: 'rgba(255,255,255,0.4)',
            fontSize: 24,
            textAlign: 'center',
            margin: 0,
            maxWidth: 600,
          }}
        >
          AI-powered study plans, deadlines &amp; tutor — all in one place.
        </p>
      </div>
    ),
    {
      width: 1200,
      height: 630,
    }
  )
}
