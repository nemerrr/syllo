export default function ScheduleLoading() {
  return (
    <div className="p-4 sm:p-6 lg:p-8 animate-pulse">
      <div className="flex items-center justify-between mb-6">
        <div className="h-8 w-48 rounded-lg" style={{ background: 'var(--bg-surface)' }} />
        <div className="h-9 w-28 rounded-lg" style={{ background: 'var(--bg-surface)' }} />
      </div>
      <div className="h-[600px] rounded-2xl" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }} />
    </div>
  )
}
