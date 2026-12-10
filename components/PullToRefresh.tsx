'use client'

import { useState, useRef, useCallback, useEffect } from 'react'
import { Loader2 } from 'lucide-react'

interface PullToRefreshProps {
  onRefresh: () => Promise<void>
  children: React.ReactNode
}

export default function PullToRefresh({ onRefresh, children }: PullToRefreshProps) {
  const [pulling, setPulling] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [pullDistance, setPullDistance] = useState(0)
  const startY = useRef(0)
  const containerRef = useRef<HTMLDivElement>(null)

  const THRESHOLD = 80

  const handleTouchStart = useCallback((e: TouchEvent) => {
    // Only activate when scrolled to top
    if (window.scrollY > 0) return
    startY.current = e.touches[0].clientY
    setPulling(true)
  }, [])

  const handleTouchMove = useCallback((e: TouchEvent) => {
    if (!pulling || refreshing) return
    const deltaY = e.touches[0].clientY - startY.current
    if (deltaY > 0) {
      // Apply diminishing returns to pull distance
      setPullDistance(Math.min(deltaY * 0.5, 120))
    }
  }, [pulling, refreshing])

  const handleTouchEnd = useCallback(async () => {
    if (!pulling) return
    if (pullDistance >= THRESHOLD && !refreshing) {
      setRefreshing(true)
      setPullDistance(THRESHOLD * 0.6)
      try {
        await onRefresh()
      } catch { /* silent */ }
      setRefreshing(false)
    }
    setPulling(false)
    setPullDistance(0)
  }, [pulling, pullDistance, refreshing, onRefresh])

  useEffect(() => {
    const el = containerRef.current
    if (!el) return

    el.addEventListener('touchstart', handleTouchStart, { passive: true })
    el.addEventListener('touchmove', handleTouchMove, { passive: true })
    el.addEventListener('touchend', handleTouchEnd)

    return () => {
      el.removeEventListener('touchstart', handleTouchStart)
      el.removeEventListener('touchmove', handleTouchMove)
      el.removeEventListener('touchend', handleTouchEnd)
    }
  }, [handleTouchStart, handleTouchMove, handleTouchEnd])

  const progress = Math.min(pullDistance / THRESHOLD, 1)

  return (
    <div ref={containerRef} className="relative lg:contents">
      {/* Pull indicator */}
      {(pullDistance > 10 || refreshing) && (
        <div
          className="flex items-center justify-center transition-all duration-150 lg:hidden overflow-hidden"
          style={{ height: pullDistance > 10 ? pullDistance : refreshing ? 48 : 0 }}
        >
          <Loader2
            size={20}
            className={refreshing ? 'animate-spin' : ''}
            style={{
              color: 'var(--accent-text)',
              opacity: progress,
              transform: `rotate(${progress * 360}deg)`,
              transition: refreshing ? 'none' : 'transform 0.1s',
            }}
          />
        </div>
      )}
      {children}
    </div>
  )
}
