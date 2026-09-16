/**
 * Syllo brand logo components
 *
 * SylloIcon   — the raw SVG mark (S letterform), no background
 * SylloMark   — icon inside the branded container (indigo rounded square)
 * SylloWordmark — full horizontal lockup: mark + logotype + tagline
 */

interface SylloIconProps {
  size?: number
  className?: string
  strokeWidth?: number
}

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
      {/* Professional S letterform — two flowing arcs meeting at center */}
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

export function SylloMark({ size = 28 }: SylloMarkProps) {
  const iconSize = Math.round(size * 0.62)
  return (
    <div
      style={{ width: size, height: size }}
      className="relative shrink-0 rounded-[30%] flex items-center justify-center overflow-hidden"
    >
      {/* Gradient background */}
      <svg
        width={size}
        height={size}
        viewBox="0 0 28 28"
        className="absolute inset-0"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="syllo-bg" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#6366f1" />
            <stop offset="100%" stopColor="#4f46e5" />
          </linearGradient>
          <linearGradient id="syllo-glow" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#818cf8" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#4f46e5" stopOpacity="0" />
          </linearGradient>
        </defs>
        <rect width="28" height="28" rx="8" fill="url(#syllo-bg)" />
        {/* Subtle inner top-left shine */}
        <rect width="28" height="14" rx="8" fill="url(#syllo-glow)" />
      </svg>
      {/* Drop shadow layer */}
      <div
        className="absolute inset-0 rounded-[30%] shadow-lg shadow-indigo-500/40"
        aria-hidden="true"
      />
      <SylloIcon size={iconSize} className="relative text-white" strokeWidth={2.5} />
    </div>
  )
}

interface SylloWordmarkProps {
  /** Show the "Academic OS" tagline below the name */
  tagline?: boolean
  /** Size of the mark container in px */
  markSize?: number
}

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
