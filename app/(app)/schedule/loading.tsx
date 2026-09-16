export default function ScheduleLoading() {
  return (
    <div className="p-4 sm:p-6 lg:p-8 animate-pulse">
      <div className="flex items-center justify-between mb-6">
        <div className="h-8 w-48 bg-zinc-800 rounded-lg" />
        <div className="h-9 w-28 bg-zinc-800 rounded-lg" />
      </div>
      <div className="h-[600px] bg-zinc-900 rounded-2xl border border-zinc-800" />
    </div>
  )
}
