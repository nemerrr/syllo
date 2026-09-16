export default function ProgressLoading() {
  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl animate-pulse">
      <div className="mb-6">
        <div className="h-8 w-40 bg-zinc-800 rounded-lg mb-2" />
        <div className="h-4 w-52 bg-zinc-800/60 rounded" />
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {[1, 2, 3, 4].map(i => (
          <div key={i} className="h-24 bg-zinc-900 rounded-xl border border-zinc-800" />
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="h-64 bg-zinc-900 rounded-xl border border-zinc-800" />
        <div className="h-64 bg-zinc-900 rounded-xl border border-zinc-800" />
      </div>
    </div>
  )
}
