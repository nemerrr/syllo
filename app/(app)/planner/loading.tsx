export default function PlannerLoading() {
  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-5xl animate-pulse">
      <div className="mb-6">
        <div className="h-8 w-36 bg-zinc-800 rounded-lg mb-2" />
        <div className="h-4 w-48 bg-zinc-800/60 rounded" />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-4">
          <div className="h-48 bg-zinc-900 rounded-xl border border-zinc-800" />
          <div className="h-48 bg-zinc-900 rounded-xl border border-zinc-800" />
        </div>
        <div className="h-96 bg-zinc-900 rounded-xl border border-zinc-800" />
      </div>
    </div>
  )
}
