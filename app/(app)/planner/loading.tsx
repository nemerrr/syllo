export default function PlannerLoading() {
  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-5xl animate-pulse">
      <div className="mb-6">
        <div className="h-8 w-36 rounded-lg mb-2" style={{ background: 'var(--bg-surface)' }} />
        <div className="h-4 w-48 rounded" style={{ background: 'var(--bg-surface)' }} />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-4">
          <div className="h-48 rounded-xl" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }} />
          <div className="h-48 rounded-xl" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }} />
        </div>
        <div className="h-96 rounded-xl" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }} />
      </div>
    </div>
  )
}
