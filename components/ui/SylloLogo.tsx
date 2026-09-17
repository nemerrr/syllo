/**
 * Syllo brand logo components
 * All components now use the official syllo logo image.
 *
 * SylloMark     — square logo mark (rounded corners), used in navbars & icons
 * SylloWordmark — horizontal lockup: mark + optional "Academic OS" tagline
 * SylloIcon     — raw SVG S letterform, for OG images / special use
 */
import Image from 'next/image'

interface SylloIconProps {
  size?: number
  className?: string
  strokeWidth?: number
}

/** Raw SVG S — kept for opengraph-image and special contexts */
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

/** Square logo mark — shows the official syllo logo image with rounded corners */
export function SylloMark({ size = 28 }: SylloMarkProps) {
  const radius = Math.round(size * 0.22)
  return (
    <div
      className="relative shrink-0 overflow-hidden shadow-lg shadow-indigo-500/30"
      style={{ width: size, height: size, borderRadius: radius }}
    >
      <Image
        src="/syllo-logo.png"
        alt="Syllo"
        width={size}
        height={size}
        className="object-cover"
        priority
      />
    </div>
  )
}

interface SylloWordmarkProps {
  /** Show the "Academic OS" tagline below the name */
  tagline?: boolean
  /** Size of the mark container in px */
  markSize?: number
}

/**
 * Horizontal lockup: logo mark + "Academic OS" tagline (optional)
 * The logo already contains the "syllo" wordmark so no extra text is needed.
 */
export function SylloWordmark({ tagline = true, markSize = 28 }: SylloWordmarkProps) {
  return (
    <div className="flex items-center gap-2.5">
      <SylloMark size={markSize} />
      {tagline && (
        <div className="text-[10px] font-semibold text-zinc-500 tracking-widest uppercase leading-none">
          Academic OS
        </div>
      )}
    </div>
  )
}
