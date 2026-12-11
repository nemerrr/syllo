import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight, Check, AlertTriangle, Clock, FileText } from 'lucide-react'
import { SylloMark } from '@/components/ui/SylloLogo'
import ThemeToggle from '@/components/ui/ThemeToggle'
import LandingMobileMenu from '@/components/layout/LandingMobileMenu'
import LandingAuthNav from '@/components/layout/LandingAuthNav'

export const metadata: Metadata = {
  alternates: { canonical: '/' },
}

export default function LandingPage() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'Syllo',
    url: 'https://www.syllolb.com',
    applicationCategory: 'EducationApplication',
    operatingSystem: 'Web',
    description: 'Syllo is an AI-powered study tool for university students who are behind. Upload your lectures, activate Panic Mode, and get an emergency study plan in seconds. Founded by Habib Nemer.',
    author: {
      '@type': 'Person',
      name: 'Habib Nemer',
    },
    offers: [
      { '@type': 'Offer', price: '0', priceCurrency: 'USD', name: 'Free' },
      { '@type': 'Offer', price: '20', priceCurrency: 'USD', name: 'Syllo Pro', billingPeriod: 'P1M' },
    ],
    featureList: [
      'Panic Mode emergency study schedule',
      'AI Tutor powered by course material',
      'Practice quiz generator',
      'Revision sheet generator',
      'AI study planner',
      'PDF and lecture upload',
    ],
  }


  return (
    <main className="relative min-h-screen text-[var(--fg)]" style={{ overflowX: 'hidden', background: 'var(--bg)' }}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* ── NAVBAR ── */}
      <header className="fixed top-0 left-0 right-0 z-40" style={{ background: 'var(--bg)', borderBottom: '1px solid var(--border)', paddingTop: 'env(safe-area-inset-top, 0px)' }}>
        <div className="max-w-5xl mx-auto px-5 h-14 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <SylloMark size={24} />
            <span className="font-black text-sm tracking-tight" style={{ color: 'var(--fg)' }}>Syllo</span>
          </Link>
          <nav className="hidden sm:flex items-center gap-4 text-sm" style={{ color: 'var(--fg-dim)' }}>
            <a href="#how-it-works" className="hover:opacity-100 transition-colors px-2 py-2">How it works</a>
            <a href="#pricing" className="hover:opacity-100 transition-colors px-2 py-2">Pricing</a>
          </nav>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <LandingAuthNav />
            <LandingMobileMenu />
          </div>
        </div>
      </header>

      {/* ── HERO ── */}
      <section className="relative px-5 pt-28 sm:pt-40 pb-10 sm:pb-16">
        <div className="max-w-5xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-14 items-center">
            {/* Left: copy */}
            <div className="text-center lg:text-left">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full mb-6 text-xs font-bold"
                style={{ background: 'rgba(244,63,94,0.08)', border: '1px solid rgba(244,63,94,0.15)', color: 'rgba(244,63,94,0.7)' }}>
                <AlertTriangle size={11} />
                Panic Mode
              </div>

              <h1 className="text-[2.2rem] sm:text-5xl font-black leading-[1.08] tracking-[-0.03em] mb-4" style={{ color: 'var(--fg)' }}>
                Turn your lectures into a study plan<br />
                <span className="text-indigo-400">you can actually follow.</span>
              </h1>

              <p className="text-[15px] sm:text-lg leading-relaxed mb-2 max-w-md mx-auto lg:mx-0" style={{ color: 'var(--fg-dim)' }}>
                Syllo is an AI study assistant for university students. Upload your course material, ask grounded questions, and plan what to study next.
              </p>
              <p className="text-xs sm:text-sm mb-8" style={{ color: 'var(--fg-faint)' }}>6 chapters. 14 hours. One plan. Powered by your actual course material.</p>

              <div className="flex flex-col items-center lg:items-start gap-3">
                <Link
                  href="/signup"
                  className="inline-flex items-center gap-2.5 bg-indigo-500 hover:bg-indigo-400 text-white px-8 py-4 rounded-2xl font-bold text-base transition-all group w-full sm:w-auto justify-center"
                  style={{ boxShadow: '0 0 0 1px rgba(99,102,241,0.3), 0 16px 40px -10px rgba(99,102,241,0.35)' }}
                >
                  Start studying free
                  <ArrowRight size={16} className="group-hover:translate-x-0.5 transition-transform" />
                </Link>
                <Link href="/login" className="text-sm transition-colors py-1" style={{ color: 'var(--fg-faint)' }}>
                  Already have an account? Sign in
                </Link>
              </div>
            </div>

            {/* Right: Panic Mode mockup */}
            <div className="rounded-2xl overflow-hidden border border-red-500/15"
              style={{ background: 'var(--bg-card)', boxShadow: '0 40px 80px -20px rgba(0,0,0,0.25), 0 0 0 1px rgba(244,63,94,0.07)' }}>
              <div className="px-4 py-3 border-b border-red-500/10 flex items-center gap-2"
                style={{ background: 'rgba(244,63,94,0.05)' }}>
                <AlertTriangle size={13} className="text-red-400" />
                <span className="text-xs font-bold text-red-400">PANIC MODE — Emergency Plan</span>
              </div>
              <div className="p-4 space-y-3">
                <div className="flex items-center justify-between p-3 rounded-xl border border-red-500/10"
                  style={{ background: 'rgba(244,63,94,0.05)' }}>
                  <div>
                    <div className="text-xs font-bold" style={{ color: 'var(--fg)' }}>EXAM — Monday 9:00 AM</div>
                    <div className="text-[10px] mt-0.5" style={{ color: 'var(--fg-faint)' }}>Business Law — 6 chapters</div>
                  </div>
                  <div className="text-right">
                    <div className="text-lg font-black text-red-400">14h</div>
                    <div className="text-[10px] text-red-400/50">remaining</div>
                  </div>
                </div>
                <div className="text-[10px] font-bold uppercase tracking-widest" style={{ color: 'var(--fg-faint)' }}>Your emergency schedule</div>
                {[
                  { time: '19:00', task: 'Chapters 1-2 · Core concepts', dot: 'bg-red-500' },
                  { time: '20:30', task: 'Chapters 3-4 · Case studies', dot: 'bg-amber-500' },
                  { time: '22:00', task: 'Practice quiz · All chapters', dot: 'bg-amber-500' },
                  { time: '23:00', task: 'Revision sheet review', dot: 'bg-emerald-500' },
                  { time: '08:00', task: 'Quick review · Key terms', dot: 'bg-emerald-500' },
                ].map(b => (
                  <div key={b.time} className="flex items-center gap-3 p-2 rounded-lg" style={{ background: 'var(--bg-surface)' }}>
                    <Clock size={11} className="shrink-0" style={{ color: 'var(--fg-faint)' }} />
                    <span className="text-[11px] font-bold w-10 shrink-0" style={{ color: 'var(--fg-dim)' }}>{b.time}</span>
                    <span className="text-xs flex-1" style={{ color: 'var(--fg-med)' }}>{b.task}</span>
                    <div className={`w-1.5 h-1.5 rounded-full ${b.dot} shrink-0`} />
                  </div>
                ))}
                <div className="p-3 rounded-xl border border-indigo-500/15 text-xs text-indigo-300/60" style={{ background: 'rgba(99,102,241,0.05)' }}>
                  Focus on chapters 3-4 — highest weight in past exams.
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── TRUST BAR ── */}
      <section className="py-10 px-5" style={{ borderTop: '1px solid var(--border-sub)' }}>
        <div className="max-w-4xl mx-auto text-center">
          <p className="text-xs font-semibold uppercase tracking-widest mb-6" style={{ color: 'var(--fg-faint)' }}>
            Trusted by students at
          </p>
          <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-4">
            {['Lebanese International University', 'Lebanese University', 'American University of Beirut', 'Beirut Arab University', 'Notre Dame University'].map(uni => (
              <span key={uni} className="text-sm font-semibold opacity-50" style={{ color: 'var(--fg-dim)' }}>{uni}</span>
            ))}
          </div>
        </div>
      </section>

      {/* ── HOW IT WORKS ── */}
      <section id="how-it-works" className="py-14 sm:py-20 px-5" style={{ borderTop: '1px solid var(--border-sub)' }}>
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-10 sm:mb-14">
            <div className="text-xs font-bold text-indigo-400/60 uppercase tracking-widest mb-3">How it works</div>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight mb-3" style={{ color: 'var(--fg)' }}>
              Three steps to studying smarter.
            </h2>
            <p className="text-sm max-w-md mx-auto" style={{ color: 'var(--fg-dim)' }}>
              Upload your material, ask questions grounded in your notes, and let Syllo plan what to study next.
            </p>
          </div>

          {/* Steps */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-14 sm:mb-16">
            {[
              { num: '1', title: 'Upload your lectures', desc: 'Drop in PDFs, slides, or notes. Syllo reads and indexes them so the AI understands your actual course material.', color: 'indigo' },
              { num: '2', title: 'Ask grounded questions', desc: 'Chat with the AI Tutor. Answers come from your uploaded notes — not generic internet content — with source citations.', color: 'violet' },
              { num: '3', title: 'Plan and practice', desc: 'Generate quizzes, revision sheets, and study plans. Use Panic Mode when exams are close for an emergency schedule.', color: 'rose' },
            ].map(s => (
              <div key={s.num} className="rounded-2xl p-5 sm:p-6 relative" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-sm font-black mb-4 ${
                  s.color === 'indigo' ? 'bg-indigo-500/15 text-indigo-400 border border-indigo-500/25' :
                  s.color === 'violet' ? 'bg-violet-500/15 text-violet-400 border border-violet-500/25' :
                  'bg-rose-500/15 text-rose-400 border border-rose-500/25'
                }`}>
                  {s.num}
                </div>
                <h3 className="text-base font-bold mb-2" style={{ color: 'var(--fg)' }}>{s.title}</h3>
                <p className="text-xs leading-relaxed" style={{ color: 'var(--fg-dim)' }}>{s.desc}</p>
              </div>
            ))}
          </div>

          {/* AI Tutor Demo */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
            <div>
              <div className="text-xs font-bold text-indigo-400/60 uppercase tracking-widest mb-3">AI Tutor</div>
              <h2 className="text-2xl sm:text-3xl font-black tracking-tight mb-4" style={{ color: 'var(--fg)' }}>
                Ask questions from your own lectures.
              </h2>
              <p className="text-sm leading-relaxed mb-6" style={{ color: 'var(--fg-dim)' }}>
                Upload your PDFs and slides. Syllo reads them and answers your questions with explanations grounded in your actual course material — not generic internet content.
              </p>
              <div className="space-y-2.5">
                {['Answers based on your uploaded notes', 'Explains concepts step by step', 'Works for every subject'].map(f => (
                  <div key={f} className="flex items-center gap-2.5 text-sm" style={{ color: 'var(--fg-dim)' }}>
                    <Check size={13} className="text-indigo-400 shrink-0" />
                    {f}
                  </div>
                ))}
              </div>
            </div>

            {/* Chat mockup */}
            <div className="rounded-2xl overflow-hidden" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
              <div className="px-4 py-3 flex items-center gap-2" style={{ borderBottom: '1px solid var(--border-sub)' }}>
                <div className="w-2 h-2 rounded-full bg-indigo-500" />
                <span className="text-xs font-medium" style={{ color: 'var(--fg-dim)' }}>Syllo AI Tutor</span>
              </div>
              <div className="p-4 space-y-3">
                <div className="flex items-center gap-2.5 px-3 py-2 rounded-xl w-fit"
                  style={{ background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.15)' }}>
                  <FileText size={12} className="text-indigo-400" />
                  <span className="text-[11px] text-indigo-300/70">Business Law — Chapter 4.pdf</span>
                </div>
                <div className="flex justify-end">
                  <div className="bg-indigo-500 text-white text-xs rounded-2xl rounded-tr-sm px-3 py-2 max-w-[75%]">
                    Explain consideration in simple terms.
                  </div>
                </div>
                <div className="flex gap-2">
                  <div className="w-6 h-6 rounded-full flex items-center justify-center text-[9px] font-bold shrink-0 mt-0.5" style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', color: 'var(--fg-dim)' }}>AI</div>
                  <div className="rounded-2xl rounded-tl-sm px-3 py-2.5 text-xs leading-relaxed" style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-sub)', color: 'var(--fg-dim)' }}>
                    <p className="font-semibold mb-1.5" style={{ color: 'var(--fg)' }}>Consideration — Simple Explanation</p>
                    <p className="text-[11px] mb-2" style={{ color: 'var(--fg-dim)' }}>Consideration is something of value exchanged between parties. Without it, there&apos;s no valid contract.</p>
                    <div className="space-y-1 text-[11px]" style={{ color: 'var(--fg-dim)' }}>
                      <div>→ <strong style={{ color: 'var(--fg)' }}>Promise for a promise</strong> — &quot;I&apos;ll pay you $100 if you fix my car.&quot;</div>
                      <div>→ <strong style={{ color: 'var(--fg)' }}>Must be real</strong> — past acts don&apos;t count.</div>
                      <div>→ <strong style={{ color: 'var(--fg)' }}>Doesn&apos;t need to be equal</strong> — courts don&apos;t judge fairness.</div>
                    </div>
                    <p className="text-[10px] text-indigo-400/60 mt-2">Want practice questions on this topic?</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── PRICING ── */}
      <section id="pricing" className="py-16 sm:py-24 px-5" style={{ borderTop: '1px solid var(--border-sub)' }}>
        <div className="max-w-2xl mx-auto">
          <div className="text-center mb-10">
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight mb-2" style={{ color: 'var(--fg)' }}>
              Simple, student-friendly pricing.
            </h2>
            <p className="text-sm" style={{ color: 'var(--fg-faint)' }}>No surprise bills. You control how much AI you use.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Free */}
            <div className="rounded-2xl p-6" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
              <div className="mb-5">
                <div className="text-xs font-bold uppercase tracking-widest mb-1" style={{ color: 'var(--fg-faint)' }}>Free</div>
                <div className="text-4xl font-black" style={{ color: 'var(--fg)' }}>$0</div>
                <div className="text-xs mt-1" style={{ color: 'var(--fg-faint)' }}>forever, no credit card</div>
              </div>
              <div className="space-y-2.5 mb-7">
                {[
                  '200 AI credits per day',
                  '5 quiz generations / month',
                  'PDF & document upload',
                  'AI Tutor (chat)',
                  'Study planner',
                  'Deadline tracker',
                ].map(f => (
                  <div key={f} className="flex items-center gap-2.5 text-xs" style={{ color: 'var(--fg-dim)' }}>
                    <div className="w-4 h-4 rounded-full flex items-center justify-center shrink-0"
                      style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)' }}>
                      <Check size={8} style={{ color: 'var(--fg-dim)' }} />
                    </div>
                    {f}
                  </div>
                ))}
              </div>
              <Link href="/signup"
                className="w-full flex items-center justify-center py-3 rounded-xl text-sm font-bold transition-all" style={{ color: 'var(--fg-dim)', border: '1px solid var(--border)' }}>
                Start for free
              </Link>
            </div>

            {/* Pro */}
            <div className="relative rounded-2xl overflow-hidden border border-indigo-500/25 p-6"
              style={{ background: 'var(--bg-card)', boxShadow: '0 0 0 1px rgba(99,102,241,0.06), 0 20px 40px -10px rgba(99,102,241,0.18)' }}>
              <div className="absolute top-3 right-3">
                <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-indigo-500/15 text-indigo-400 border border-indigo-500/25">
                  POPULAR
                </span>
              </div>
              <div className="absolute top-0 left-0 w-40 h-40 bg-indigo-500/5 rounded-full -translate-y-1/2 -translate-x-1/2 blur-2xl pointer-events-none" />
              <div className="mb-5 relative">
                <div className="text-xs font-bold text-indigo-400/70 uppercase tracking-widest mb-1">Syllo Pro</div>
                <div className="flex items-baseline gap-0.5">
                  <span className="text-4xl font-black" style={{ color: 'var(--fg)' }}>$20</span>
                  <span className="text-sm" style={{ color: 'var(--fg-faint)' }}>/month</span>
                </div>
                <div className="text-xs mt-1" style={{ color: 'var(--fg-faint)' }}>Introductory price · Cancel anytime</div>
              </div>
              <div className="space-y-2.5 mb-7">
                {[
                  'Unlimited AI credits',
                  'Unlimited quiz generations',
                  '2 GB lecture storage',
                  'Everything in Free',
                  'PDF & slide upload (unlimited)',
                  'Quiz generator',
                  'Revision sheets',
                  'Teaching Mode + AI Voice',
                  'Panic Mode',
                  'Progress tracking',
                ].map(f => (
                  <div key={f} className="flex items-center gap-2.5 text-xs" style={{ color: 'var(--fg-dim)' }}>
                    <div className="w-4 h-4 rounded-full flex items-center justify-center shrink-0"
                      style={{ background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.22)' }}>
                      <Check size={8} className="text-indigo-400" />
                    </div>
                    {f}
                  </div>
                ))}
              </div>
              <Link
                href="/signup?plan=pro"
                className="w-full flex items-center justify-center gap-2 text-white py-3.5 rounded-xl font-bold text-sm transition-all group"
                style={{ background: 'linear-gradient(135deg, #6366f1 0%, #7c3aed 100%)', boxShadow: '0 8px 20px -4px rgba(99,102,241,0.3)' }}
              >
                Get Pro — $20/month
                <ArrowRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
              </Link>
              <p className="text-center text-[10px] mt-3" style={{ color: 'var(--fg-faint)' }}>No credit card needed to sign up</p>
            </div>
          </div>
        </div>
      </section>

      {/* ── FINAL CTA ── */}
      <section className="py-16 sm:py-20 px-5" style={{ borderTop: '1px solid var(--border-sub)' }}>
        <div className="max-w-xl mx-auto text-center">
          <h2 className="text-2xl sm:text-4xl font-black tracking-tight mb-4" style={{ color: 'var(--fg)' }}>
            Ready to study smarter?
          </h2>
          <p className="text-sm mb-8" style={{ color: 'var(--fg-faint)' }}>
            Upload your lectures and walk into your next exam with a plan.
          </p>
          <Link
            href="/signup"
            className="inline-flex items-center gap-2.5 bg-indigo-500 hover:bg-indigo-400 text-white px-8 py-4 rounded-2xl font-bold text-base transition-all group"
            style={{ boxShadow: '0 0 0 1px rgba(99,102,241,0.3), 0 16px 40px -10px rgba(99,102,241,0.3)' }}
          >
            Start studying free
            <ArrowRight size={16} className="group-hover:translate-x-0.5 transition-transform" />
          </Link>
          <p className="text-xs mt-4" style={{ color: 'var(--fg-faint)' }}>Free forever · No credit card required</p>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer className="py-8 px-5" style={{ borderTop: '1px solid var(--border)' }}>
        <div className="max-w-5xl mx-auto">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <SylloMark size={18} />
                <span className="font-black text-sm" style={{ color: 'var(--fg)' }}>Syllo</span>
              </div>
              <span className="text-[11px]" style={{ color: 'var(--fg-faint)' }}>© 2026 Syllo. All rights reserved.</span>
            </div>
            <div className="flex items-center gap-1 text-xs" style={{ color: 'var(--fg-faint)' }}>
              <a href="mailto:support@syllolb.com" className="transition-colors hover:opacity-80 px-2 py-2">Support</a>
              <a href="https://wa.me/96171813883" target="_blank" rel="noopener noreferrer" className="text-green-400/40 hover:text-green-400/80 transition-colors px-2 py-2">WhatsApp</a>
              <Link href="/privacy" className="transition-colors hover:opacity-80 px-2 py-2">Privacy</Link>
              <Link href="/terms" className="transition-colors hover:opacity-80 px-2 py-2">Terms</Link>
              <Link href="/login" className="transition-colors hover:opacity-80 px-2 py-2">Sign in</Link>
            </div>
          </div>
          <div className="text-center sm:text-left mt-3">
            <p className="text-[11px]" style={{ color: 'var(--fg-faint)' }}>Built by <span className="text-indigo-400/60 font-semibold">Habib Nemer</span> · Your data is encrypted and never used for AI training.</p>
          </div>
        </div>
      </footer>
    </main>
  )
}
