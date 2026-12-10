export default function CoursesLoading() {
  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto animate-pulse">
      <div className="flex items-center justify-between mb-8">
        <div>
          <div className="h-7 w-32 rounded-lg mb-2" style={{ background: 'var(--bg-surface)' }} />
          <div className="h-4 w-24 rounded" style={{ background: 'var(--bg-surface)' }} />
        </div>
        <div className="h-10 w-28 rounded-xl" style={{ background: 'var(--bg-surface)' }} />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {[1, 2, 3, 4, 5, 6].map(i => (
          <div key={i} className="rounded-2xl p-5 space-y-3" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl" style={{ background: 'var(--bg-surface)' }} />
              <div className="flex-1">
                <div className="h-4 w-24 rounded-lg mb-1" style={{ background: 'var(--bg-surface)' }} />
                <div className="h-3 w-16 rounded" style={{ background: 'var(--bg-surface)' }} />
              </div>
            </div>
            <div className="flex gap-3">
              <div className="h-3 w-16 rounded" style={{ background: 'var(--bg-surface)' }} />
              <div className="h-3 w-16 rounded" style={{ background: 'var(--bg-surface)' }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
