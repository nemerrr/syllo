'use client'

import { useRef, useState, useCallback } from 'react'
import { Trash2 } from 'lucide-react'
import { haptic } from '@/lib/haptics'

interface SwipeableRowProps {
  children: React.ReactNode
  onDelete: () => void
  disabled?: boolean
}

const THRESHOLD = 80
const MAX_SWIPE = 100

export default function SwipeableRow({ children, onDelete, disabled }: SwipeableRowProps) {
  const [offset, setOffset] = useState(0)
  const [swiping, setSwiping] = useState(false)
  const startX = useRef(0)
  const startY = useRef(0)
  const currentOffset = useRef(0)
  const locked = useRef(false) // lock direction after first move
  const isHorizontal = useRef(false)

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    if (disabled) return
    startX.current = e.touches[0].clientX
    startY.current = e.touches[0].clientY
    locked.current = false
    isHorizontal.current = false
  }, [disabled])

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (disabled) return
    const dx = e.touches[0].clientX - startX.current
    const dy = e.touches[0].clientY - startY.current

    // Lock direction on first significant move
    if (!locked.current && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) {
      locked.current = true
      isHorizontal.current = Math.abs(dx) > Math.abs(dy)
    }

    if (!locked.current || !isHorizontal.current) return

    // Only allow left swipe (negative dx)
    const clamped = Math.min(0, Math.max(-MAX_SWIPE, dx))
    currentOffset.current = clamped
    setOffset(clamped)
    if (!swiping) setSwiping(true)
  }, [disabled, swiping])

  const handleTouchEnd = useCallback(() => {
    if (!swiping) return
    if (currentOffset.current < -THRESHOLD) {
      haptic('medium')
      onDelete()
    }
    currentOffset.current = 0
    setOffset(0)
    setSwiping(false)
  }, [swiping, onDelete])

  const pct = Math.min(1, Math.abs(offset) / THRESHOLD)

  return (
    <div className="relative overflow-hidden rounded-xl lg:contents">
      {/* Delete background — only visible on mobile */}
      <div
        className="absolute inset-0 flex items-center justify-end pr-5 rounded-xl lg:hidden"
        style={{
          background: `rgba(239,68,68,${0.15 + pct * 0.35})`,
          opacity: Math.abs(offset) > 5 ? 1 : 0,
          transition: swiping ? 'none' : 'opacity 0.2s',
        }}
      >
        <Trash2
          size={18}
          className="text-red-400 transition-transform"
          style={{ transform: `scale(${0.8 + pct * 0.4})` }}
        />
      </div>

      {/* Content */}
      <div
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        className="relative lg:contents"
        style={{
          transform: `translateX(${offset}px)`,
          transition: swiping ? 'none' : 'transform 0.25s ease-out',
        }}
      >
        {children}
      </div>
    </div>
  )
}
