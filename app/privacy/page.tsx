import Link from 'next/link'
import { SylloMark } from '@/components/ui/SylloLogo'
import { ArrowLeft } from 'lucide-react'

export const metadata = {
  title: 'Privacy Policy',
  description: 'How Syllo collects, uses and protects your data.',
  alternates: { canonical: '/privacy' },
}

export default function PrivacyPage() {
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
        <h1 className="text-3xl sm:text-4xl font-black text-white mb-2 tracking-tight">Privacy Policy</h1>
        <p className="text-white/50 text-sm mb-10">Last updated: November 2026</p>

        <div className="space-y-8 text-white/60 leading-relaxed text-sm sm:text-base">

          <section>
            <h2 className="text-lg font-bold text-white mb-3">What we collect</h2>
            <p>When you create an account, we collect your email address and the information you choose to provide in your student profile (name, university, major, year). When you use the AI Tutor, we store the messages in that conversation so you can continue where you left off.</p>
            <p className="mt-3">If you upload PDFs or lecture slides, those files are stored securely and associated only with your account.</p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-white mb-3">How we use your data</h2>
            <ul className="space-y-2 list-disc list-outside ml-5">
              <li>To provide the service — your course material is used to answer your questions in the AI Tutor.</li>
              <li>To improve your experience — deadlines and courses you add are used to build your study plans.</li>
              <li>We do <strong className="text-white">not</strong> sell your data to third parties.</li>
              <li>We do <strong className="text-white">not</strong> use your uploaded files or conversations to train AI models.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-bold text-white mb-3">AI and uploaded content</h2>
            <p>Your uploaded PDFs and messages are sent to the following AI providers to generate responses: <strong className="text-white">Groq</strong> (Meta Llama models). These providers process the content to return an answer and do not use your data for model training. We keep your files and conversations on our servers only as long as your account is active.</p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-white mb-3">Data storage</h2>
            <p>Your data is stored in Supabase (PostgreSQL) on servers in the EU. Uploaded files are stored in Supabase Storage. Both are encrypted at rest and in transit.</p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-white mb-3">Your rights</h2>
            <ul className="space-y-2 list-disc list-outside ml-5">
              <li><strong className="text-white">Delete your account</strong> — You can delete your account and all associated data at any time from Settings in the app, or by emailing us. Deletion is processed within 30 days.</li>
              <li><strong className="text-white">Export your data</strong> — You can request a copy of all data we hold about you (profile, courses, conversations, uploaded files) by emailing <a href="mailto:support@syllolb.com" className="text-indigo-400 hover:underline">support@syllolb.com</a>. We will provide a machine-readable export within 30 days.</li>
              <li><strong className="text-white">Rectification</strong> — You can update your profile information at any time from Settings.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-bold text-white mb-3">Cookies</h2>
            <p>We use a single authentication cookie to keep you signed in. We do not use advertising or tracking cookies.</p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-white mb-3">Contact</h2>
            <p>Questions about your data? Email us at <a href="mailto:support@syllolb.com" className="text-indigo-400 hover:underline">support@syllolb.com</a> or reach out through the app.</p>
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
