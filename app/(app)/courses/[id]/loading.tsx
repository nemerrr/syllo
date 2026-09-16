export default function CourseDetailLoading() {
  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl animate-pulse">
      <div className="flex items-center gap-3 mb-6">
        <div className="h-8 w-8 bg-zinc-800 rounded-full" />
        <div className="h-7 w-48 bg-zinc-800 rounded-lg" />
      </div>
      <div className="flex gap-2 mb-6">
        {[1, 2, 3, 4].map(i => (
          <div key={i} className="h-8 w-24 bg-zinc-800 rounded-lg" />
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <div className="h-32 bg-zinc-900 rounded-xl border border-zinc-800" />
          <div className="h-48 bg-zinc-900 rounded-xl border border-zinc-800" />
          <div className="h-48 bg-zinc-900 rounded-xl border border-zinc-800" />
        </div>
        <div className="space-y-4">
          <div className="h-40 bg-zinc-900 rounded-xl border border-zinc-800" />
          <div className="h-40 bg-zinc-900 rounded-xl border border-zinc-800" />
        </div>
      </div>
    </div>
  )
}
