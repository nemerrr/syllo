export default function ToolsLoading() {
  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-5xl animate-pulse">
      <div className="mb-8">
        <div className="h-8 w-48 rounded-lg mb-2" style={{ background: 'var(--bg-surface)' }} />
        <div className="h-4 w-64 rounded" style={{ background: 'var(--bg-surface)' }} />
      </div>
      <div className="flex gap-2 mb-6">
        {[1, 2, 3, 4].map(i => (
          <div key={i} className="h-8 w-24 rounded-lg" style={{ background: 'var(--bg-surface)' }} />
        ))}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[1, 2, 3].map(i => (
          <div key={i} className="h-64 rounded-2xl" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }} />
        ))}
      </div>
    </div>
  )
}
