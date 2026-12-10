export default function CalendarLoading() {
  return (
    <div className="p-4 sm:p-6 max-w-5xl mx-auto animate-pulse">
      <div className="mb-6">
        <div className="h-7 w-28 rounded-lg mb-2" style={{ background: 'var(--bg-surface)' }} />
        <div className="h-4 w-40 rounded" style={{ background: 'var(--bg-surface)' }} />
      </div>
      <div className="rounded-2xl p-5" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
        {/* Calendar header */}
        <div className="flex items-center justify-between mb-4">
          <div className="h-6 w-32 rounded-lg" style={{ background: 'var(--bg-surface)' }} />
          <div className="flex gap-2">
            <div className="w-8 h-8 rounded-lg" style={{ background: 'var(--bg-surface)' }} />
            <div className="w-8 h-8 rounded-lg" style={{ background: 'var(--bg-surface)' }} />
          </div>
        </div>
        {/* Calendar grid */}
        <div className="grid grid-cols-7 gap-1">
          {Array.from({ length: 35 }).map((_, i) => (
            <div key={i} className="h-10 sm:h-16 rounded-lg" style={{ background: 'var(--bg-surface)' }} />
          ))}
        </div>
      </div>
    </div>
  )
}
