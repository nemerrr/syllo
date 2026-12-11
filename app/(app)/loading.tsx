export default function Loading() {
  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-5xl mx-auto animate-pulse">
      <div className="h-8 w-48 rounded-lg mb-2" style={{ background: 'var(--bg-surface)' }} />
      <div className="h-4 w-72 rounded-lg mb-8" style={{ background: 'var(--bg-surface)' }} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3].map(i => (
          <div key={i} className="h-32 rounded-2xl" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }} />
        ))}
      </div>
    </div>
  )
}
