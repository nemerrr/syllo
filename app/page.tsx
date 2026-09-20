import Link from 'next/link'
import { Brain, Zap, Calendar, Target, ArrowRight, Check, TrendingUp, Shield } from 'lucide-react'
import { SylloMark } from '@/components/ui/SylloLogo'

export default function LandingPage() {
  return (
    <div className="relative min-h-screen bg-[#050508] text-white overflow-x-hidden">

      {/* Subtle radial glow at top */}
      <div className="absolute inset-x-0 top-0 h-[600px] pointer-events-none"
        style={{ background: 'radial-gradient(ellipse 80% 50% at 50% -10%, rgba(99,102,241,0.15) 0%, transparent 70%)' }} />

      {/* ── NAVBAR ── */}
      <header className="fixed top-0 left-0 right-0 z-40 border-b border-white/[0.06]"
        style={{ background: 'rgba(5,5,8,0.9)', backdropFilter: 'blur(20px)', paddingTop: 'env(safe-area-inset-top, 0px)' }}>
        <div className="max-w-6xl mx-auto px-5 h-14 sm:h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <SylloMark size={26} />
            <span className="font-black text-white text-sm tracking-tight">Syllo</span>
          </Link>
          <nav className="hidden sm:flex items-center gap-6 text-sm text-white/40">
            <a href="#features" className="hover:text-white transition-colors">Features</a>
            <a href="#pricing" className="hover:text-white transition-colors">Pricing</a>
          </nav>
          <div className="flex items-center gap-2 sm:gap-3">
            <Link href="/login" className="text-sm text-white/40 hover:text-white transition-colors hidden sm:block px-3 py-2">
              Sign in
            </Link>
            <Link href="/signup" className="bg-indigo-500 hover:bg-indigo-400 text-white px-4 sm:px-5 py-2 rounded-xl text-sm font-bold transition-all">
              Get started
            </Link>
          </div>
        </div>
      </header>

      {/* ── HERO ── */}
      <section className="relative px-5 pt-36 sm:pt-44 pb-16 sm:pb-24">
        <div className="max-w-2xl mx-auto text-center">

          {/* Badge */}
          <div className="inline-flex items-center gap-2 border border-indigo-500/20 rounded-full px-4 py-1.5 text-xs font-medium text-indigo-300/70 mb-8"
            style={{ background: 'rgba(99,102,241,0.07)' }}>
            <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-pulse" />
            AI academic assistant · Free to start
          </div>

          <h1 className="text-[40px] sm:text-6xl lg:text-7xl font-black text-white leading-[1.02] tracking-[-0.03em] mb-6">
            Study smarter.<br />
            <span style={{ background: 'linear-gradient(135deg, #818cf8 0%, #a78bfa 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              Stress less.
            </span>
          </h1>

          <p className="text-white/40 text-base sm:text-lg leading-relaxed max-w-lg mx-auto mb-10">
            Syllo tracks your deadlines, answers questions about your course material,
            and helps you build a study plan that fits your actual schedule.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mb-6">
            <Link
              href="/signup"
              className="inline-flex items-center gap-2.5 bg-indigo-500 hover:bg-indigo-400 text-white px-8 py-3.5 rounded-2xl font-bold text-base transition-all group w-full sm:w-auto justify-center"
              style={{ boxShadow: '0 0 0 1px rgba(99,102,241,0.35), 0 16px 40px -10px rgba(99,102,241,0.3)' }}
            >
              Start for free
              <ArrowRight size={17} className="group-hover:translate-x-0.5 transition-transform" />
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 text-sm text-white/45 hover:text-white transition-colors py-3.5 px-6 rounded-2xl border border-white/8 hover:border-white/15 w-full sm:w-auto justify-center"
            >
              Already have an account
            </Link>
          </div>

          <p className="text-xs text-white/20">No credit card required · Cancel anytime</p>
        </div>

        {/* Product screenshot mockup */}
        <div className="max-w-3xl mx-auto mt-14 sm:mt-20 relative">
          <div className="absolute -inset-4 rounded-3xl pointer-events-none"
            style={{ background: 'radial-gradient(ellipse 70% 50% at 50% 100%, rgba(99,102,241,0.12) 0%, transparent 70%)' }} />
          <div className="relative rounded-2xl sm:rounded-3xl overflow-hidden border border-white/[0.07]"
            style={{ background: 'rgba(10,10,16,0.95)', boxShadow: '0 40px 80px -20px rgba(0,0,0,0.9), 0 0 0 1px rgba(255,255,255,0.04)' }}>
            {/* Browser bar */}
            <div className="flex items-center gap-2 px-4 py-3 border-b border-white/[0.05]"
              style={{ background: 'rgba(15,15,22,0.8)' }}>
              <div className="w-2.5 h-2.5 rounded-full bg-white/10" />
              <div className="w-2.5 h-2.5 rounded-full bg-white/10" />
              <div className="w-2.5 h-2.5 rounded-full bg-white/10" />
              <div className="flex-1 mx-3 h-5 rounded-md flex items-center px-3" style={{ background: 'rgba(255,255,255,0.03)' }}>
                <span className="text-[10px] text-white/15">syllolb.vercel.app/ai</span>
              </div>
            </div>
            {/* Fake chat */}
            <div className="p-5 sm:p-7 space-y-4">
              <div className="flex justify-end">
                <div className="bg-indigo-500 text-white text-sm rounded-2xl rounded-tr-sm px-4 py-2.5 max-w-[75%] leading-relaxed">
                  Can you explain contract law remedies for my business law exam tomorrow?
                </div>
              </div>
              <div className="flex gap-3">
                <div className="w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold text-zinc-300 shrink-0 mt-1 border border-zinc-700" style={{ background: 'rgba(40,40,50,1)' }}>AI</div>
                <div className="text-sm rounded-2xl rounded-tl-sm px-4 py-3.5 max-w-[80%] leading-relaxed border border-zinc-700/50" style={{ background: 'rgba(28,28,38,1)', color: 'rgba(220,220,230,1)' }}>
                  <p className="font-semibold text-white mb-2.5">Contract Remedies — Quick Guide</p>
                  <div className="space-y-2 text-xs text-zinc-300">
                    <div><strong className="text-white">Compensatory damages</strong> — restores the injured party to where they&apos;d be if the contract was performed.</div>
                    <div><strong className="text-white">Specific performance</strong> — court orders the breaching party to fulfill the contract. Used when the subject is unique.</div>
                    <div><strong className="text-white">Rescission</strong> — cancels the contract and returns both parties to their pre-contract positions.</div>
                    <div><strong className="text-white">Liquidated damages</strong> — a pre-agreed amount written into the contract for breach scenarios.</div>
                  </div>
                  <p className="text-xs text-zinc-500 mt-3">Want me to create practice questions on each type?</p>
                </div>
              </div>
              <div className="flex items-center gap-3 opacity-40">
                <div className="flex-1 h-10 rounded-xl border border-white/6 flex items-center px-4" style={{ background: 'rgba(255,255,255,0.02)' }}>
                  <span className="text-xs text-white/25">Ask about your course material...</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── FEATURES ── */}
      <section id="features" className="py-16 sm:py-24 px-5 border-t border-white/[0.04]">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-2xl sm:text-4xl font-black text-white tracking-tight mb-3">Built for how students actually study</h2>
            <p className="text-white/30 text-sm sm:text-base max-w-sm mx-auto">Not how teachers think you should.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            {[
              {
                icon: Brain,
                color: 'text-indigo-400',
                bg: 'rgba(99,102,241,0.07)',
                border: 'rgba(99,102,241,0.18)',
                title: 'AI Tutor with your own material',
                desc: 'Ask anything about your courses. Upload your PDFs and slides, and get answers grounded in your actual lecture notes — not generic internet content.',
              },
              {
                icon: Zap,
                color: 'text-rose-400',
                bg: 'rgba(244,63,94,0.07)',
                border: 'rgba(244,63,94,0.18)',
                title: 'Panic Mode',
                desc: 'Exams in 48 hours and behind? One tap builds a focused recovery plan based on your remaining time and what matters most.',
              },
              {
                icon: Target,
                color: 'text-violet-400',
                bg: 'rgba(139,92,246,0.07)',
                border: 'rgba(139,92,246,0.18)',
                title: 'Quiz Generator',
                desc: 'Generate practice questions from your notes in seconds. Active recall is the most effective study technique — Syllo makes it effortless.',
              },
              {
                icon: Calendar,
                color: 'text-emerald-400',
                bg: 'rgba(16,185,129,0.07)',
                border: 'rgba(16,185,129,0.18)',
                title: 'Smart Study Planner',
                desc: 'Your study schedule built around your real deadlines and available hours. See exactly what to work on today — no more guessing.',
              },
              {
                icon: TrendingUp,
                color: 'text-amber-400',
                bg: 'rgba(245,158,11,0.07)',
                border: 'rgba(245,158,11,0.18)',
                title: 'Progress Tracking',
                desc: 'Track quiz scores, study hours, and assignment status across all your courses. See where you stand before it becomes a problem.',
              },
              {
                icon: Shield,
                color: 'text-cyan-400',
                bg: 'rgba(6,182,212,0.07)',
                border: 'rgba(6,182,212,0.18)',
                title: 'Developer API',
                desc: 'Building something for students? Syllo\'s API lets you add AI tutoring, quiz generation, and study plans to any app.',
              },
            ].map(f => (
              <div key={f.title} className="rounded-2xl p-5 sm:p-6 border"
                style={{ background: f.bg, borderColor: f.border }}>
                <div className="w-9 h-9 rounded-xl flex items-center justify-center mb-4"
                  style={{ background: 'rgba(0,0,0,0.25)', border: `1px solid ${f.border}` }}>
                  <f.icon size={16} className={f.color} />
                </div>
                <h3 className="font-bold text-white mb-1.5 text-sm sm:text-base">{f.title}</h3>
                <p className="text-sm text-white/35 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── PRICING ── */}
      <section id="pricing" className="py-16 sm:py-24 px-5 border-t border-white/[0.04]">
        <div className="max-w-md mx-auto">
          <div className="text-center mb-10">
            <h2 className="text-2xl sm:text-4xl font-black text-white tracking-tight mb-2">Start free. No card needed.</h2>
            <p className="text-white/30 text-sm sm:text-base">Free for 7 days, then $9.99/month. We&apos;ll ask before charging you.</p>
          </div>

          <div className="relative rounded-2xl sm:rounded-3xl overflow-hidden border border-indigo-500/20"
            style={{ background: 'rgba(10,10,16,0.98)', boxShadow: '0 0 0 1px rgba(99,102,241,0.08), 0 40px 60px -20px rgba(99,102,241,0.15)' }}>

            <div className="px-5 py-3 border-b border-indigo-500/15 flex items-center justify-between"
              style={{ background: 'linear-gradient(135deg, rgba(99,102,241,0.12) 0%, rgba(139,92,246,0.07) 100%)' }}>
              <span className="text-sm font-bold text-indigo-300">Free for 7 days</span>
              <span className="text-xs font-medium text-white/30">then $9.99 / month</span>
            </div>

            <div className="p-6 sm:p-8">
              <p className="text-white/25 text-xs sm:text-sm mb-6">
                After your trial ends, your account pauses — we don&apos;t charge you without warning. Reactivate any time.
              </p>

              <div className="space-y-2.5 mb-7">
                {[
                  'AI Tutor — questions from your actual notes',
                  'Smart study planner & deadline tracker',
                  'Upload your PDFs & lecture slides',
                  'Auto-generate quizzes from your material',
                  'Panic Mode for exam emergencies',
                  'Progress tracking across all courses',
                  'Developer API access',
                ].map(f => (
                  <div key={f} className="flex items-center gap-3 text-xs sm:text-sm text-white/55">
                    <div className="w-4 h-4 sm:w-5 sm:h-5 rounded-full flex items-center justify-center shrink-0"
                      style={{ background: 'rgba(99,102,241,0.12)', border: '1px solid rgba(99,102,241,0.25)' }}>
                      <Check size={9} className="text-indigo-400" />
                    </div>
                    {f}
                  </div>
                ))}
              </div>

              <Link
                href="/signup"
                className="w-full flex items-center justify-center gap-2 text-white py-3.5 rounded-xl font-bold text-sm sm:text-base transition-all group"
                style={{ background: 'linear-gradient(135deg, #6366f1 0%, #7c3aed 100%)', boxShadow: '0 0 0 1px rgba(99,102,241,0.35), 0 10px 30px -6px rgba(99,102,241,0.35)' }}
              >
                Start my free trial
                <ArrowRight size={16} className="group-hover:translate-x-0.5 transition-transform" />
              </Link>

              <div className="flex items-center justify-center gap-1.5 mt-4 text-xs text-white/18">
                <Shield size={11} />
                No credit card · Cancel anytime · Account pauses, not charges
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer className="border-t border-white/[0.05] py-8 px-5">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <SylloMark size={20} />
            <span className="text-sm font-bold text-white">Syllo</span>
            <span className="text-xs text-white/15 ml-1">Academic OS</span>
          </div>
          <p className="text-xs text-white/15 order-last sm:order-none">© 2026 Syllo</p>
          <div className="flex flex-wrap justify-center gap-5">
            <Link href="/login" className="text-xs text-white/25 hover:text-white/60 transition-colors">Sign in</Link>
            <Link href="/signup" className="text-xs text-white/25 hover:text-white/60 transition-colors">Sign up</Link>
            <Link href="/privacy" className="text-xs text-white/25 hover:text-white/60 transition-colors">Privacy</Link>
            <Link href="/terms" className="text-xs text-white/25 hover:text-white/60 transition-colors">Terms</Link>
            <a href="https://wa.me/96171813883" target="_blank" rel="noopener noreferrer" className="text-xs text-green-400/60 hover:text-green-400 transition-colors">+961 71 813 883</a>
          </div>
        </div>
      </footer>
    </div>
  )
}
