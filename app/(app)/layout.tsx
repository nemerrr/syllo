import Sidebar from '@/components/layout/Sidebar'
import MobileNav from '@/components/layout/MobileNav'

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-zinc-950">
      <Sidebar />
      <MobileNav />
      <main className="lg:pl-60 pb-20 lg:pb-0 min-h-screen">
        {children}
      </main>
    </div>
  )
}
