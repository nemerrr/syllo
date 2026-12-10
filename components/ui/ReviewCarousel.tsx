'use client'

import { useEffect, useState, useRef, useCallback } from 'react'
import { Star, ChevronLeft, ChevronRight } from 'lucide-react'

interface Testimonial {
  quote: string
  name: string
  major: string
  uni: string
}

export default function ReviewCarousel({ testimonials }: { testimonials: Testimonial[] }) {
  const [current, setCurrent] = useState(0)
  const [paused, setPaused] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [dragX, setDragX] = useState(0)
  const startX = useRef(0)
  const total = testimonials.length

  const next = useCallback(() => setCurrent(i => (i + 1) % total), [total])
  const prev = useCallback(() => setCurrent(i => (i - 1 + total) % total), [total])

  // Auto-advance
  useEffect(() => {
    if (paused || dragging) return
    const timer = setInterval(next, 3500)
    return () => clearInterval(timer)
  }, [paused, dragging, next])

  // Touch handlers
  function onTouchStart(e: React.TouchEvent) {
    setPaused(true)
    setDragging(true)
    startX.current = e.touches[0].clientX
    setDragX(0)
  }

  function onTouchMove(e: React.TouchEvent) {
    if (!dragging) return
    setDragX(e.touches[0].clientX - startX.current)
  }

  function onTouchEnd() {
    setDragging(false)
    if (Math.abs(dragX) > 50) {
      if (dragX < 0) next()
      else prev()
    }
    setDragX(0)
    setTimeout(() => setPaused(false), 4000)
  }

  // Mouse drag handlers (desktop)
  function onMouseDown(e: React.MouseEvent) {
    setPaused(true)
    setDragging(true)
    startX.current = e.clientX
    setDragX(0)
  }

  function onMouseMove(e: React.MouseEvent) {
    if (!dragging) return
    setDragX(e.clientX - startX.current)
  }

  function onMouseUp() {
    if (!dragging) return
    setDragging(false)
    if (Math.abs(dragX) > 50) {
      if (dragX < 0) next()
      else prev()
    }
    setDragX(0)
  }

  return (
    <div
      className="relative"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => { setPaused(false); if (dragging) { setDragging(false); setDragX(0) } }}
    >
      {/* Carousel viewport */}
      <div
        className="overflow-hidden rounded-2xl"
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        onMouseDown={onMouseDown}
        onMouseMove={onMouseMove}
        onMouseUp={onMouseUp}
      >
        <div
          className="flex"
          style={{
            transform: `translateX(calc(-${current * 100}% + ${dragX}px))`,
            transition: dragging ? 'none' : 'transform 0.5s cubic-bezier(0.25, 0.46, 0.45, 0.94)',
            cursor: dragging ? 'grabbing' : 'grab',
            userSelect: 'none',
          }}
        >
          {testimonials.map((t) => (
            <div
              key={t.name}
              className="w-full shrink-0 px-2 sm:px-8"
            >
              <div
                className="rounded-2xl p-6 sm:p-8 mx-auto max-w-lg"
                style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}
              >
                <div className="flex gap-0.5 mb-4">
                  {[1, 2, 3, 4, 5].map(s => (
                    <Star key={s} size={14} className="text-amber-400 fill-amber-400" />
                  ))}
                </div>
                <p className="text-base sm:text-lg leading-relaxed mb-5 font-medium" style={{ color: 'var(--fg-dim)' }}>
                  &ldquo;{t.quote}&rdquo;
                </p>
                <div className="flex items-center gap-3">
                  <div
                    className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold text-indigo-400"
                    style={{ background: 'rgba(99,102,241,0.15)' }}
                  >
                    {t.name[0]}
                  </div>
                  <div>
                    <p className="text-sm font-semibold" style={{ color: 'var(--fg)' }}>{t.name}</p>
                    <p className="text-xs" style={{ color: 'var(--fg-faint)' }}>{t.major}, {t.uni}</p>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Arrows — desktop */}
      <button
        onClick={prev}
        aria-label="Previous review"
        className="hidden sm:flex absolute left-0 top-1/2 -translate-y-1/2 -translate-x-1 w-9 h-9 rounded-full items-center justify-center border transition-all hover:scale-110 z-10"
        style={{ background: 'var(--bg-card)', borderColor: 'var(--border)', color: 'var(--fg-dim)' }}
      >
        <ChevronLeft size={16} />
      </button>
      <button
        onClick={next}
        aria-label="Next review"
        className="hidden sm:flex absolute right-0 top-1/2 -translate-y-1/2 translate-x-1 w-9 h-9 rounded-full items-center justify-center border transition-all hover:scale-110 z-10"
        style={{ background: 'var(--bg-card)', borderColor: 'var(--border)', color: 'var(--fg-dim)' }}
      >
        <ChevronRight size={16} />
      </button>

      {/* Dots */}
      <div className="flex justify-center gap-2 mt-5">
        {testimonials.map((_, i) => (
          <button
            key={i}
            onClick={() => setCurrent(i)}
            className="transition-all duration-300 rounded-full"
            style={{
              width: current === i ? 24 : 8,
              height: 8,
              background: current === i ? '#6366f1' : 'var(--border)',
            }}
          />
        ))}
      </div>
    </div>
  )
}
