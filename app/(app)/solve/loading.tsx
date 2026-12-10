export default function SolveLoading() {
  return (
    <div className="p-4 sm:p-6 max-w-3xl mx-auto animate-pulse">
      <div className="mb-6">
        <div className="h-7 w-28 rounded-lg mb-2" style={{ background: 'var(--bg-surface)' }} />
        <div className="h-4 w-48 rounded" style={{ background: 'var(--bg-surface)' }} />
      </div>
      <div className="rounded-2xl p-6 space-y-4" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
        <div className="h-32 rounded-xl" style={{ background: 'var(--bg-surface)' }} />
        <div className="h-12 rounded-xl" style={{ background: 'var(--bg-surface)' }} />
      </div>
    </div>
  )
}
