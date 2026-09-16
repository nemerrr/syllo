import { ImageResponse } from 'next/og'

export const runtime = 'edge'
export const size = { width: 180, height: 180 }
export const contentType = 'image/png'

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: 180,
          height: 180,
          background: '#6366f1',
          borderRadius: 40,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <svg width="100" height="100" viewBox="0 0 32 32" fill="none">
          <path d="M8 20L16 8L24 20" stroke="white" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"/>
          <path d="M11 17h10" stroke="white" strokeWidth="3" strokeLinecap="round"/>
          <circle cx="16" cy="25" r="2.5" fill="white"/>
        </svg>
      </div>
    ),
    { ...size }
  )
}
