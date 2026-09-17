import Link from 'next/link'
import { Brain, Zap, Calendar, Target, ArrowRight, Check, Star } from 'lucide-react'
import { SylloMark, SylloIcon } from '@/components/ui/SylloLogo'

export default function LandingPage() {
  return (
    <div className="relative min-h-screen bg-[#030305] text-white overflow-x-hidden">

      {/* Background blobs */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-[-20%] left-[10%] w-[600px] h-[600px] rounded-full bg-indigo-600/10 blur-3xl" />
        <div className="absolute top-[40%] right-[-10%] w-[400px] h-[400px] rounded-full bg-violet-600/8 blur-3xl" />
        <div className="absolute bottom-[-10%] left-[20%] w-[400px] h-[400px] rounded-full bg-indigo-500/6 blur-2xl" />
      </div>

      {/* ── NAVBAR ── */}
      <header className="fixed top-0 left-0 right-0 z-40 border-b border-white/5 bg-[#030305]/80 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-5 h-14 sm:h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <SylloMark size={28} />
            <span className="font-black text-white text-sm tracking-tight">Syllo</span>
          </Link>
          <div className="flex items-center gap-2 sm:gap-3">
            <Link href="/login" className="text-sm text-white/50 hover:text-white transition-colors hidden sm:block px-3 py-2">
              Sign in
            </Link>
            <Link href="/signup" className="bg-indigo-500 hover:bg-indigo-400 text-white px-4 sm:px-5 py-2 rounded-xl text-sm font-bold transition-all shadow-lg shadow-indigo-500/30">
              Start free
            </Link>
          </div>
        </div>
      </header>

      {/* ── HERO ── */}
      <section className="relative pt-24 sm:pt-32 pb-14 sm:pb-20 px-5">
        <div className="max-w-2xl mx-auto text-center">

          <div className="w-16 h-16 sm:w-20 sm:h-20 mx-auto mb-6 sm:mb-8 relative">
            <div className="absolute inset-0 bg-indigo-500/25 blur-2xl rounded-3xl" />
            <SylloMark size={80} />
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-[64px] font-black text-white leading-[1.06] tracking-tighter mb-4 sm:mb-5">
            Your academic life,{' '}
            <span className="bg-gradient-to-r from-indigo-400 to-violet-400 bg-clip-text text-transparent">
              finally under control.
            </span>
          </h1>

          <p className="text-white/40 text-base sm:text-lg mb-8 sm:mb-10 leading-relaxed max-w-lg mx-auto">
            AI that reads your syllabi, tracks deadlines, and tells you exactly what to study — every day.
          </p>

          <Link
            href="/signup"
            className="inline-flex items-center gap-2 bg-indigo-500 hover:bg-indigo-400 text-white px-8 sm:px-10 py-3.5 sm:py-4 rounded-2xl font-bold text-base transition-all shadow-2xl shadow-indigo-500/30 group mb-4"
          >
            Get started free
            <ArrowRight size={18} className="group-hover:translate-x-0.5 transition-transform" />
          </Link>

          <p className="text-sm text-white/25">7 days free · No credit card · Cancel anytime</p>
        </div>
      </section>

      {/* ── 3 KEY FEATURES ── */}
      <section className="py-12 sm:py-20 px-5">
        <div className="max-w-4xl mx-auto">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
            {[
              { icon: Brain, color: 'text-indigo-400', bg: 'bg-indigo-500/10 border-indigo-500/20', title: 'AI Tutor', desc: 'Ask anything about your courses. Get answers cited directly from your own lecture slides and notes.' },
              { icon: Zap, color: 'text-red-400', bg: 'bg-red-500/10 border-red-500/20', title: 'Panic Mode', desc: 'Exams in 48 hours and behind? Get an emergency recovery plan — prioritized and realistic.' },
              { icon: Target, color: 'text-purple-400', bg: 'bg-purple-500/10 border-purple-500/20', title: 'Quiz Generator', desc: 'Auto-generate quizzes from your notes. Track weak topics and predict exam readiness.' },
            ].map(f => (
              <div key={f.title} className="bg-white/[0.02] border border-white/8 rounded-2xl p-5 sm:p-6">
                <div className={`w-9 h-9 sm:w-10 sm:h-10 ${f.bg} border rounded-xl flex items-center justify-center mb-3 sm:mb-4`}>
                  <f.icon size={16} className={f.color} />
                </div>
                <h3 className="font-bold text-white mb-1.5 text-sm sm:text-base">{f.title}</h3>
                <p className="text-sm text-white/40 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── MORE FEATURES — desktop only ── */}
      <section className="hidden sm:block py-8 px-5">
        <div className="max-w-4xl mx-auto">
          <div className="grid grid-cols-3 gap-4">
            {[
              { icon: Calendar, color: 'text-amber-400', bg: 'bg-amber-500/10 border-amber-500/20', title: 'Intelligent Planner', desc: 'Study sessions auto-scheduled around your availability. Adjusts in real time when you fall behind.' },
              { icon: Brain, color: 'text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/20', title: 'Course Knowledge Base', desc: 'Upload PDFs & slides. Ask your AI tutor anything — it cites the exact page from your material.' },
              { icon: Zap, color: 'text-cyan-400', bg: 'bg-cyan-500/10 border-cyan-500/20', title: 'Progress Tracking', desc: 'See your mastery per topic, quiz performance, and study hours across all courses.' },
            ].map(f => (
              <div key={f.title} className="bg-white/[0.02] border border-white/8 rounded-2xl p-6">
                <div className={`w-10 h-10 ${f.bg} border rounded-xl flex items-center justify-center mb-4`}>
                  <f.icon size={18} className={f.color} />
                </div>
                <h3 className="font-bold text-white mb-2">{f.title}</h3>
                <p className="text-sm text-white/40 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── TESTIMONIALS — 1 on mobile, 3 on desktop ── */}
      <section className="py-12 sm:py-16 px-5">
        <div className="max-w-3xl mx-auto">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
            {[
              { quote: "Syllo told me exactly which chapter to study the night before my biochemistry exam. I passed.", name: "Layla K.", major: "Medicine, Year 3" },
              { quote: "Panic Mode is genius. I had 4 exams in 5 days and it built me a survival plan in seconds.", name: "Omar R.", major: "Engineering, Year 2" },
              { quote: "Finally an app that actually understands my course material, not just my calendar.", name: "Sara M.", major: "Law, Year 1" },
            ].map((t, i) => (
              <div key={i} className={`bg-white/[0.02] border border-white/8 rounded-2xl p-5 ${i > 0 ? 'hidden sm:block' : ''}`}>
                <div className="flex gap-0.5 mb-3">
                  {[1,2,3,4,5].map(s => <Star key={s} size={12} className="text-amber-400 fill-amber-400" />)}
                </div>
                <p className="text-sm text-white/60 leading-relaxed mb-4">&ldquo;{t.quote}&rdquo;</p>
                <div>
                  <div className="text-sm font-semibold text-white">{t.name}</div>
                  <div className="text-xs text-white/30">{t.major}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── PRICING ── */}
      <section className="py-12 sm:py-20 px-5">
        <div className="max-w-sm sm:max-w-lg mx-auto">
          <div className="text-center mb-8 sm:mb-10">
            <h2 className="text-2xl sm:text-4xl font-black text-white mb-2 tracking-tight">Simple, honest pricing.</h2>
            <p className="text-white/40 text-sm sm:text-base">Try everything free. No card required.</p>
          </div>

          <div className="relative">
            <div className="absolute inset-0 bg-indigo-500/15 blur-3xl rounded-3xl" />
            <div className="relative bg-white/[0.04] border border-indigo-500/30 rounded-2xl sm:rounded-3xl overflow-hidden">

              {/* Ribbon */}
              <div className="bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2.5 flex items-center justify-between">
                <span className="text-sm font-black text-white tracking-wide">7 DAYS FREE</span>
                <span className="text-xs font-bold bg-white/20 rounded-full px-3 py-1 text-white">Then $9.99/mo</span>
              </div>

              <div className="p-5 sm:p-8">
                {/* Price */}
                <div className="flex items-end gap-2 mb-1">
                  <span className="text-base text-white/30 line-through mb-1">$9.99</span>
                  <span className="text-6xl sm:text-7xl font-black text-white leading-none tracking-tighter">$0</span>
                  <span className="text-white/40 text-sm mb-2">/ 7 days</span>
                </div>
                <p className="text-white/40 text-xs sm:text-sm mb-6 sm:mb-8">Full access to every feature. Cancel anytime.</p>

                {/* Features */}
                <div className="space-y-2.5 sm:space-y-3 mb-6 sm:mb-8">
                  {[
                    'AI Tutor — ask anything about your courses',
                    'Smart study planner & schedule builder',
                    'Upload unlimited PDFs & lecture slides',
                    'Auto-generate quizzes from your notes',
                    'Panic Mode for exam emergencies',
                    'Progress tracking & weak-area detection',
                  ].map(f => (
                    <div key={f} className="flex items-center gap-2.5 sm:gap-3 text-xs sm:text-sm text-white/70">
                      <div className="w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-indigo-500/20 border border-indigo-500/40 flex items-center justify-center shrink-0">
                        <Check size={9} className="text-indigo-400" />
                      </div>
                      {f}
                    </div>
                  ))}
                </div>

                <Link
                  href="/signup"
                  className="w-full flex items-center justify-center gap-2 bg-indigo-500 hover:bg-indigo-400 text-white py-3.5 sm:py-4 rounded-xl sm:rounded-2xl font-black text-sm sm:text-base transition-all shadow-2xl shadow-indigo-500/30 group"
                >
                  Start my free 7-day trial
                  <ArrowRight size={16} className="group-hover:translate-x-0.5 transition-transform" />
                </Link>

                <p className="text-center text-xs text-white/25 mt-3">
                  No credit card required to start
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── FINAL CTA ── */}
      <section className="py-14 sm:py-20 px-5">
        <div className="max-w-2xl mx-auto text-center relative">
          <div className="absolute inset-0 bg-indigo-500/5 blur-3xl rounded-full" />
          <div className="relative">
            <div className="w-14 h-14 sm:w-16 sm:h-16 mx-auto mb-5 sm:mb-6">
              <div className="w-full h-full bg-gradient-to-br from-indigo-500 to-indigo-700 rounded-xl sm:rounded-2xl flex items-center justify-center shadow-2xl shadow-indigo-500/40">
                <SylloIcon size={30} className="text-white" strokeWidth={2.3} />
              </div>
            </div>
            <h2 className="text-3xl sm:text-5xl font-black text-white mb-3 sm:mb-4 tracking-tight">
              Your best semester<br />starts now.
            </h2>
            <p className="text-white/40 mb-8 sm:mb-10 text-base sm:text-lg">First 7 days free. Then $9.99/month.</p>
            <Link
              href="/signup"
              className="inline-flex items-center gap-2 bg-indigo-500 hover:bg-indigo-400 text-white px-8 sm:px-10 py-3.5 sm:py-4 rounded-xl font-bold text-base transition-all shadow-2xl shadow-indigo-500/30 group"
            >
              Get started free
              <ArrowRight size={18} className="group-hover:translate-x-0.5 transition-transform" />
            </Link>
          </div>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer className="border-t border-white/5 py-6 sm:py-8 px-5">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4">
          <div className="flex items-center gap-2">
            <SylloMark size={22} />
            <span className="text-sm font-bold text-white">Syllo</span>
            <span className="text-xs text-white/20 ml-1">· Academic OS</span>
          </div>
          <p className="text-xs text-white/20">© 2026 Syllo. Built for students, by students.</p>
          <div className="flex gap-4 sm:gap-5">
            <Link href="/login" className="text-xs text-white/30 hover:text-white/60 transition-colors">Sign in</Link>
            <Link href="/signup" className="text-xs text-white/30 hover:text-white/60 transition-colors">Sign up</Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
