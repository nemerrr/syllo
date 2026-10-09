/**
 * Syllo brand logo components
 *
 * SylloIcon     — the raw SVG mark (S letterform), no background — kept for OG/icon use
 * SylloMark     — the real syllo logo image (rounded square)
 * SylloWordmark — full horizontal lockup: logo mark + logotype text
 */

interface SylloIconProps {
  size?: number
  className?: string
  strokeWidth?: number
}

/** Raw S stroke — used in OG image and places that need a pure SVG mark */
export function SylloIcon({ size = 20, className = 'text-white', strokeWidth = 2.4 }: SylloIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M17 8C17 6.1 14.8 5 12 5C9.2 5 7 6.5 7 9C7 11.5 9.5 12.2 12 12.8C14.5 13.4 17 14.2 17 16.8C17 19.4 14.8 20.5 12 20.5C9.2 20.5 7 19 7 17.2"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  )
}

interface SylloMarkProps {
  size?: number
}

/** The official syllo logo image — square format with purple background */
export function SylloMark({ size = 28 }: SylloMarkProps) {
  const radius = Math.round(size * 0.22)
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/syllo-logo.png"
      alt="Syllo"
      width={size}
      height={size}
      style={{
        width: size,
        height: size,
        borderRadius: radius,
        display: 'block',
        objectFit: 'cover',
        flexShrink: 0,
      }}
    />
  )
}

interface SylloWordmarkProps {
  /** Show the "Academic OS" tagline below the name */
  tagline?: boolean
  /** Size of the mark container in px */
  markSize?: number
}

/** Full lockup: logo image + "Syllo" text */
export function SylloWordmark({ tagline = true, markSize = 28 }: SylloWordmarkProps) {
  return (
    <div className="flex items-center gap-2.5">
      <SylloMark size={markSize} />
      <div>
        <div className="text-sm font-black text-zinc-100 tracking-tight leading-none">Syllo</div>
        {tagline && (
          <div className="text-[10px] font-semibold text-zinc-500 tracking-widest uppercase mt-0.5 leading-none">
            Academic OS
          </div>
        )}
      </div>
    </div>
  )
}
