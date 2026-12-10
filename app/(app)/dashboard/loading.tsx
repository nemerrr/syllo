export default function DashboardLoading() {
  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl animate-pulse">
      {/* Header */}
      <div className="mb-7">
        <div className="h-4 w-24 rounded-lg mb-2" style={{ background: 'var(--bg-surface)' }} />
        <div className="h-8 w-48 rounded-lg mb-1" style={{ background: 'var(--bg-surface)' }} />
        <div className="h-3 w-32 rounded-lg" style={{ background: 'var(--bg-surface)' }} />
      </div>

      {/* Quick stats (mobile) */}
      <div className="grid grid-cols-3 gap-2 mb-5 lg:hidden">
        {[1, 2, 3].map(i => (
          <div key={i} className="rounded-2xl p-4" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
            <div className="h-7 w-8 rounded-lg mx-auto mb-2" style={{ background: 'var(--bg-surface)' }} />
            <div className="h-3 w-12 rounded mx-auto" style={{ background: 'var(--bg-surface)' }} />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-5">
          {/* Study recommendation */}
          <div className="rounded-2xl p-5" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
            <div className="h-5 w-40 rounded-lg mb-4" style={{ background: 'var(--bg-surface)' }} />
            <div className="h-12 w-full rounded-xl mb-3" style={{ background: 'var(--bg-surface)' }} />
            <div className="h-4 w-3/4 rounded-lg" style={{ background: 'var(--bg-surface)' }} />
          </div>

          {/* Course cards */}
          <div>
            <div className="h-5 w-24 rounded-lg mb-3" style={{ background: 'var(--bg-surface)' }} />
            <div className="grid grid-cols-2 gap-2.5">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="rounded-2xl p-4 h-24" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
                  <div className="w-3 h-3 rounded-full mb-4" style={{ background: 'var(--bg-surface)' }} />
                  <div className="h-4 w-20 rounded-lg mb-1" style={{ background: 'var(--bg-surface)' }} />
                  <div className="h-3 w-14 rounded" style={{ background: 'var(--bg-surface)' }} />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right column (desktop) */}
        <div className="hidden lg:flex flex-col gap-5">
          <div className="rounded-2xl p-5" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
            <div className="h-5 w-28 rounded-lg mb-4" style={{ background: 'var(--bg-surface)' }} />
            <div className="space-y-4">
              {[1, 2, 3].map(i => (
                <div key={i} className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl" style={{ background: 'var(--bg-surface)' }} />
                  <div className="flex-1 h-3 rounded" style={{ background: 'var(--bg-surface)' }} />
                  <div className="w-6 h-5 rounded" style={{ background: 'var(--bg-surface)' }} />
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-2xl p-5" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
            <div className="h-5 w-24 rounded-lg mb-4" style={{ background: 'var(--bg-surface)' }} />
            <div className="space-y-3">
              {[1, 2, 3].map(i => (
                <div key={i} className="flex items-center gap-3">
                  <div className="w-1.5 h-1.5 rounded-full" style={{ background: 'var(--bg-surface)' }} />
                  <div className="flex-1 h-3 rounded" style={{ background: 'var(--bg-surface)' }} />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
