import Link from 'next/link'
import { SylloMark } from '@/components/ui/SylloLogo'
import { ArrowLeft } from 'lucide-react'

export const metadata = {
  title: 'Terms of Service',
  description: 'Terms and conditions for using Syllo.',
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
        <p className="text-white/30 text-sm mb-10">Last updated: September 2026</p>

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
            <h2 className="text-lg font-bold text-white mb-3">Trial and billing</h2>
            <p>New accounts get 7 days of full access at no charge. No payment information is required to start. If you choose to continue after the trial, you will be charged $9.99/month. If you do nothing, your account pauses — we will not charge you without your explicit agreement. You can cancel at any time from your account settings.</p>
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
            <h2 className="text-lg font-bold text-white mb-3">Contact</h2>
            <p>Questions? Email <span className="text-indigo-400">hello@syllolb.vercel.app</span> or reach out through the app.</p>
          </section>

        </div>
      </main>

      <footer className="border-t border-white/[0.05] py-6 px-5 mt-8">
        <div className="max-w-3xl mx-auto flex items-center justify-between">
          <p className="text-xs text-white/20">© 2026 Syllo</p>
          <div className="flex gap-4">
            <Link href="/privacy" className="text-xs text-white/30 hover:text-white transition-colors">Privacy</Link>
            <Link href="/terms" className="text-xs text-white/30 hover:text-white transition-colors">Terms</Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
