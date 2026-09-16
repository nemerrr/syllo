export default function CoursesLoading() {
  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto animate-pulse">
      <div className="flex items-center justify-between mb-8">
        <div>
          <div className="h-7 w-32 bg-zinc-800 rounded-lg mb-2" />
          <div className="h-4 w-24 bg-zinc-800/60 rounded" />
        </div>
        <div className="h-9 w-28 bg-zinc-800 rounded-lg" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {[1, 2, 3, 4, 5, 6].map(i => (
          <div key={i} className="h-52 bg-zinc-900 rounded-xl border border-zinc-800" />
        ))}
      </div>
    </div>
  )
}
