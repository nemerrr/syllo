import Sidebar from '@/components/layout/Sidebar'
import MobileNav from '@/components/layout/MobileNav'
import MobileHeader from '@/components/layout/MobileHeader'

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      {/* Desktop sidebar */}
      <div className="hidden lg:block">
        <Sidebar />
      </div>

      {/* Mobile top header */}
      <MobileHeader />

      {/* Mobile bottom nav */}
      <MobileNav />

      {/* Main content — dynamic pt on mobile for header + safe area, pl-60 on desktop for sidebar */}
      <main className="lg:pl-60 lg:pt-0 pb-20 lg:pb-0 min-h-screen overflow-x-hidden" style={{ paddingTop: 'calc(3.5rem + env(safe-area-inset-top))' }}>
        {children}
      </main>
    </div>
  )
}
