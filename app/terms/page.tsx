import Link from 'next/link'
import { SylloMark } from '@/components/ui/SylloLogo'
import { ArrowLeft } from 'lucide-react'

export const metadata = {
  title: 'Terms of Service',
  description: 'Terms and conditions for using Syllo.',
  alternates: { canonical: '/terms' },
}

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-[#050508] text-white">
      <header className="border-b border-white/[0.06] px-5 py-4">
        <div className="max-w-3xl mx-auto flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <SylloMark size={22} />
            <span className="font-black text-sm">Syllo</span>
          </Link>
          <Link href="/" className="flex items-center gap-1.5 text-sm text-white/40 hover:text-white transition-colors">
            <ArrowLeft size={14} />
            Back
          </Link>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-5 py-12 sm:py-16">
        <h1 className="text-3xl sm:text-4xl font-black text-white mb-2 tracking-tight">Terms of Service</h1>
        <p className="text-white/50 text-sm mb-10">Last updated: November 2026</p>

        <div className="space-y-8 text-white/60 leading-relaxed text-sm sm:text-base">

          <section>
            <h2 className="text-lg font-bold text-white mb-3">Using Syllo</h2>
            <p>Syllo is an AI-assisted academic tool for university students. By creating an account, you agree to use the service honestly and only for lawful academic purposes. You must be at least 16 years old to use Syllo.</p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-white mb-3">Your content</h2>
            <p>You own everything you upload — your PDFs, notes, and course material. By uploading it, you give us permission to process it in order to provide the service (for example, to answer your questions using that material). We do not claim ownership of your content.</p>
            <p className="mt-3">Please only upload material you have the right to use. Do not upload content that is confidential to others or that you are not permitted to share.</p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-white mb-3">AI limitations</h2>
            <p>Syllo uses AI to help you study, but AI can make mistakes. Do not rely solely on Syllo for critical academic decisions. Always verify important information from your official course materials, textbooks, or instructors. Syllo is a study aid, not a substitute for your own understanding.</p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-white mb-3">Plans and billing</h2>
            <p>Free accounts have access to core features with a daily AI credit allowance. No payment information is required. If you upgrade to Syllo Pro ($20/month), you get unlimited AI credits and all premium features. We will not charge you without your explicit agreement. You can cancel at any time from your account settings.</p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-white mb-3">Refund policy</h2>
            <p>If you are not satisfied with Syllo Pro, you may request a refund within 7 days of your most recent payment by emailing <a href="mailto:support@syllolb.com" className="text-indigo-400 hover:underline">support@syllolb.com</a>. After 7 days, no refunds will be issued for the current billing period. When you cancel your subscription, you retain access to Pro features until the end of your current billing cycle.</p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-white mb-3">Fair use</h2>
            <p>To keep the service fair for all users, we may apply reasonable limits on the number of AI requests, uploaded files, or storage per account. We will communicate any limits clearly and in advance.</p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-white mb-3">Account termination</h2>
            <p>You can delete your account at any time. We may suspend accounts that violate these terms. If we do, we will tell you why and give you a chance to address it unless the violation is serious.</p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-white mb-3">Disclaimer</h2>
            <p>Syllo is provided as-is. We work hard to keep it reliable, but we cannot guarantee it will be available at all times or free of errors. We are not liable for any academic consequences resulting from your use of the service.</p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-white mb-3">Governing law</h2>
            <p>These terms are governed by and construed in accordance with the laws of Lebanon. Any disputes arising from or related to these terms shall be subject to the exclusive jurisdiction of the courts located in Beirut, Lebanon.</p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-white mb-3">Contact</h2>
            <p>Questions? Email <a href="mailto:support@syllolb.com" className="text-indigo-400 hover:underline">support@syllolb.com</a> or reach out through the app.</p>
          </section>

        </div>
      </main>

      <footer className="border-t border-white/[0.05] py-6 px-5 mt-8">
        <div className="max-w-3xl mx-auto flex items-center justify-between">
          <p className="text-xs text-white/50">© 2026 Syllo</p>
          <div className="flex gap-4">
            <Link href="/privacy" className="text-xs text-white/50 hover:text-white transition-colors">Privacy</Link>
            <Link href="/terms" className="text-xs text-white/50 hover:text-white transition-colors">Terms</Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
