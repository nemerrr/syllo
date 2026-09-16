export default function AILoading() {
  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-4xl animate-pulse">
      <div className="mb-6">
        <div className="h-8 w-36 bg-zinc-800 rounded-lg mb-2" />
        <div className="h-4 w-56 bg-zinc-800/60 rounded" />
      </div>
      <div className="h-[500px] bg-zinc-900 rounded-2xl border border-zinc-800" />
    </div>
  )
}
