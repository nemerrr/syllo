import Sidebar from '@/components/layout/Sidebar'
import MobileNav from '@/components/layout/MobileNav'
import MobileHeader from '@/components/layout/MobileHeader'

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen text-white overflow-x-hidden" style={{ background: '#09090f' }}>
      {/* Desktop sidebar */}
      <div className="hidden lg:block">
        <Sidebar />
      </div>

      {/* Mobile top header */}
      <MobileHeader />

      {/* Mobile bottom nav */}
      <MobileNav />

      {/* Main content */}
      <main className="lg:pl-60 lg:pt-0 pb-28 lg:pb-0 min-h-screen w-full mobile-safe-top" style={{ overflowX: 'hidden' }}>
        {children}
      </main>
    </div>
  )
}
