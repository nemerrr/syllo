import { ImageResponse } from 'next/og'

export const runtime = 'edge'
export const size = { width: 32, height: 32 }
export const contentType = 'image/png'

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: 32,
          height: 32,
          background: 'linear-gradient(145deg, #6366f1 0%, #4f46e5 100%)',
          borderRadius: 8,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
          <path
            d="M17 8C17 6.1 14.8 5 12 5C9.2 5 7 6.5 7 9C7 11.5 9.5 12.2 12 12.8C14.5 13.4 17 14.2 17 16.8C17 19.4 14.8 20.5 12 20.5C9.2 20.5 7 19 7 17.2"
            stroke="white"
            strokeWidth="2.3"
            strokeLinecap="round"
            fill="none"
          />
        </svg>
      </div>
    ),
    { ...size }
  )
}
