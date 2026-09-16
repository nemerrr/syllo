import Sidebar from '@/components/layout/Sidebar'
import MobileNav from '@/components/layout/MobileNav'

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      {/* Sidebar — desktop only */}
      <div className="hidden lg:block">
        <Sidebar />
      </div>
      {/* Mobile bottom nav */}
      <MobileNav />
      {/* Main content */}
      <main className="lg:pl-60 pb-20 lg:pb-0 min-h-screen overflow-x-hidden">
        {children}
      </main>
    </div>
  )
}
