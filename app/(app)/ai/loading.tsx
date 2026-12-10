export default function AILoading() {
  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-4xl animate-pulse">
      <div className="mb-6">
        <div className="h-8 w-36 rounded-lg mb-2" style={{ background: 'var(--bg-surface)' }} />
        <div className="h-4 w-56 rounded" style={{ background: 'var(--bg-surface)' }} />
      </div>
      <div className="rounded-2xl" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', height: '500px' }}>
        {/* Chat skeleton */}
        <div className="p-4 space-y-4">
          <div className="flex gap-3">
            <div className="w-8 h-8 rounded-full shrink-0" style={{ background: 'var(--bg-surface)' }} />
            <div className="space-y-2 flex-1">
              <div className="h-4 w-3/4 rounded-lg" style={{ background: 'var(--bg-surface)' }} />
              <div className="h-4 w-1/2 rounded-lg" style={{ background: 'var(--bg-surface)' }} />
            </div>
          </div>
          <div className="flex gap-3 justify-end">
            <div className="space-y-2">
              <div className="h-4 w-48 rounded-lg" style={{ background: 'var(--bg-surface)' }} />
            </div>
          </div>
          <div className="flex gap-3">
            <div className="w-8 h-8 rounded-full shrink-0" style={{ background: 'var(--bg-surface)' }} />
            <div className="space-y-2 flex-1">
              <div className="h-4 w-5/6 rounded-lg" style={{ background: 'var(--bg-surface)' }} />
              <div className="h-4 w-2/3 rounded-lg" style={{ background: 'var(--bg-surface)' }} />
              <div className="h-4 w-1/3 rounded-lg" style={{ background: 'var(--bg-surface)' }} />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
