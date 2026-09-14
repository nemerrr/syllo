import Link from 'next/link'
import { Brain, Zap, Calendar, Shield, Clock, FileText, Target, Star, ArrowRight } from 'lucide-react'

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#030305] text-white overflow-x-hidden">

      {/* ── Background gradient blobs ── */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-[-20%] left-[10%] w-[600px] h-[600px] rounded-full bg-indigo-600/10 blur-[120px]" />
        <div className="absolute top-[30%] right-[-10%] w-[500px] h-[500px] rounded-full bg-violet-600/8 blur-[100px]" />
        <div className="absolute bottom-[-10%] left-[20%] w-[400px] h-[400px] rounded-full bg-indigo-500/6 blur-[80px]" />
      </div>

      {/* ── NAVBAR ── */}
      <header className="fixed top-0 left-0 right-0 z-50 border-b border-white/5 bg-[#030305]/80 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-5 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-indigo-500 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-500/30">
              <svg width="17" height="17" viewBox="0 0 32 32" fill="none">
                <path d="M8 20L16 8L24 20" stroke="white" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M11 17h10" stroke="white" strokeWidth="3" strokeLinecap="round"/>
                <circle cx="16" cy="25" r="2.5" fill="white"/>
              </svg>
            </div>
            <span className="font-bold text-white text-base tracking-tight">Syllo</span>
          </Link>
          <div className="flex items-center gap-3">
            <Link href="/login" className="text-sm text-white/50 hover:text-white transition-colors hidden sm:block px-3 py-2">
              Sign in
            </Link>
            <Link href="/signup" className="bg-white text-[#030305] hover:bg-white/90 px-5 py-2 rounded-xl text-sm font-bold transition-all shadow-lg">
              Get started free
            </Link>
          </div>
        </div>
      </header>

      {/* ── HERO ── */}
      <section className="relative pt-36 pb-24 px-5">
        <div className="max-w-4xl mx-auto text-center">

          {/* Badge */}
          <div className="inline-flex items-center gap-2 bg-indigo-500/10 border border-indigo-500/20 rounded-full px-4 py-1.5 text-xs font-semibold mb-8 text-indigo-300 tracking-wide">
            <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-pulse" />
            AI-Powered Academic OS — Free for Students
          </div>

          {/* Headline */}
          <h1 className="text-5xl sm:text-6xl lg:text-[72px] font-black leading-[1.02] tracking-tighter mb-6">
            Stop guessing.
            <br />
            <span className="bg-gradient-to-r from-indigo-400 via-violet-400 to-indigo-300 bg-clip-text text-transparent">
              Start achieving.
            </span>
          </h1>

          <p className="text-lg sm:text-xl text-white/50 leading-relaxed max-w-2xl mx-auto mb-10">
            Syllo reads your syllabi, tracks your deadlines, and tells you
            <strong className="text-white/80"> exactly what to study right now</strong> — powered by AI.
          </p>

          {/* CTA buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mb-12">
            <Link
              href="/signup"
              className="w-full sm:w-auto group flex items-center justify-center gap-2 bg-indigo-500 hover:bg-indigo-400 text-white px-8 py-4 rounded-xl font-bold text-base transition-all shadow-2xl shadow-indigo-500/30 hover:shadow-indigo-500/50"
            >
              Build my Syllo — it&apos;s free
              <ArrowRight size={18} className="group-hover:translate-x-0.5 transition-transform" />
            </Link>
            <Link
              href="/login"
              className="w-full sm:w-auto border border-white/10 text-white/70 hover:border-white/20 hover:text-white px-8 py-4 rounded-xl font-semibold text-base transition-all"
            >
              I have an account
            </Link>
          </div>

          {/* Social proof */}
          <div className="flex items-center justify-center gap-1.5 text-sm text-white/30">
            <div className="flex -space-x-2">
              {['#6366f1','#8b5cf6','#ec4899','#f59e0b','#10b981'].map((c, i) => (
                <div key={i} className="w-7 h-7 rounded-full border-2 border-[#030305]" style={{ background: c }} />
              ))}
            </div>
            <span className="ml-2">Trusted by <strong className="text-white/60">1,200+</strong> students worldwide</span>
          </div>
        </div>
      </section>

      {/* ── PRODUCT PREVIEW ── */}
      <section className="px-5 pb-16">
        <div className="max-w-4xl mx-auto">
          <div className="relative">
            {/* Glow behind the card */}
            <div className="absolute inset-0 bg-indigo-500/10 blur-3xl rounded-3xl" />
            <div className="relative bg-white/[0.03] border border-white/10 rounded-2xl overflow-hidden shadow-2xl">
              {/* Browser chrome */}
              <div className="px-4 py-3 border-b border-white/5 flex items-center gap-2 bg-white/[0.02]">
                <div className="w-3 h-3 rounded-full bg-red-500/60" />
                <div className="w-3 h-3 rounded-full bg-yellow-500/60" />
                <div className="w-3 h-3 rounded-full bg-green-500/60" />
                <div className="mx-auto flex items-center gap-2 bg-white/5 rounded-md px-3 py-1">
                  <div className="w-3 h-3 rounded-sm bg-indigo-500" />
                  <span className="text-xs text-white/30 font-mono">syllo.app/dashboard</span>
                </div>
              </div>
              {/* Dashboard preview */}
              <div className="p-5 sm:p-7">
                <div className="mb-5">
                  <div className="text-xs text-white/30 mb-1 uppercase tracking-wider font-semibold">Good morning, Habib</div>
                  <div className="flex items-center gap-2">
                    <Zap size={14} className="text-indigo-400" />
                    <span className="text-xs font-bold text-indigo-400 uppercase tracking-wider">AI Priority Engine</span>
                  </div>
                </div>

                {/* Top recommendation */}
                <div className="bg-indigo-500/10 border border-indigo-500/20 rounded-xl p-4 sm:p-5 mb-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest mb-1">Exam Prep · Most Urgent</div>
                      <div className="text-lg font-bold text-white">Pharmacology Final</div>
                      <div className="text-sm text-white/40 mt-0.5">PHA 301 — Dr. Khoury</div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-3xl font-black text-indigo-400 leading-none">94</div>
                      <div className="text-[10px] text-white/30 mt-1">priority score</div>
                    </div>
                  </div>
                  <div className="flex gap-4 mt-3 text-sm text-white/40">
                    <span className="flex items-center gap-1.5"><Clock size={12} /> 45 min session</span>
                    <span className="flex items-center gap-1.5"><Calendar size={12} /> 3 days left</span>
                  </div>
                </div>

                {/* AI reasoning */}
                <div className="text-sm text-white/40 border-l-2 border-indigo-500/30 pl-3 mb-4 leading-relaxed">
                  Your exam is in 3 days. You&apos;re weakest in drug metabolism (42% quiz accuracy). Chapter 8 is a prerequisite for tomorrow&apos;s lecture.
                </div>

                {/* Action buttons */}
                <div className="flex gap-2">
                  <div className="flex-1 bg-indigo-500 text-white text-sm font-bold py-2.5 rounded-lg text-center cursor-default">
                    Start Study Session →
                  </div>
                  <div className="px-4 py-2.5 border border-white/10 text-white/40 rounded-lg text-sm cursor-default">
                    Reschedule
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── FEATURES ── */}
      <section className="py-24 px-5">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-14">
            <div className="inline-block text-xs font-bold uppercase tracking-widest text-indigo-400 mb-4">Features</div>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white mb-4 tracking-tight">
              Everything a serious student needs.
            </h2>
            <p className="text-white/40 text-lg max-w-xl mx-auto">No fluff. Just the tools that actually make you study better and score higher.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              {
                icon: Brain,
                color: 'text-indigo-400', bg: 'bg-indigo-500/10 border-indigo-500/20',
                title: 'AI Academic Agent',
                desc: 'Ask "what should I study now?" and get a data-driven answer based on your deadlines, quiz performance, and weak areas.',
              },
              {
                icon: Zap,
                color: 'text-red-400', bg: 'bg-red-500/10 border-red-500/20',
                title: 'Panic Mode',
                desc: 'Exams in 48 hours and behind on everything? Get an emergency recovery plan — realistic, prioritized, and compassionate.',
              },
              {
                icon: FileText,
                color: 'text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/20',
                title: 'Course Knowledge Base',
                desc: 'Upload your PDFs, slides, and notes. Ask your AI tutor anything — it cites the exact page from your own material.',
              },
              {
                icon: Calendar,
                color: 'text-amber-400', bg: 'bg-amber-500/10 border-amber-500/20',
                title: 'Intelligent Planner',
                desc: 'Study sessions automatically scheduled around your availability. Adjusts in real time when you fall behind.',
              },
              {
                icon: Target,
                color: 'text-purple-400', bg: 'bg-purple-500/10 border-purple-500/20',
                title: 'Quiz Generator',
                desc: 'Auto-generate quizzes from your uploaded material. Track weak topics, measure improvement, predict exam readiness.',
              },
              {
                icon: Shield,
                color: 'text-cyan-400', bg: 'bg-cyan-500/10 border-cyan-500/20',
                title: 'Completely Private',
                desc: 'Your academic materials belong to you. Every row is locked to your account — no other student can see your data.',
              },
            ].map(f => (
              <div key={f.title} className="group bg-white/[0.02] hover:bg-white/[0.04] border border-white/8 hover:border-white/12 rounded-2xl p-6 transition-all duration-200">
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

      {/* ── HOW IT WORKS ── */}
      <section className="py-24 px-5">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-14">
            <div className="inline-block text-xs font-bold uppercase tracking-widest text-indigo-400 mb-4">How it works</div>
            <h2 className="text-3xl sm:text-4xl font-black text-white mb-3 tracking-tight">
              From signup to study plan<br />in under 5 minutes.
            </h2>
          </div>

          <div className="relative">
            {/* Connector line */}
            <div className="absolute left-5 top-8 bottom-8 w-px bg-gradient-to-b from-indigo-500/40 via-indigo-500/20 to-transparent hidden sm:block" />

            <div className="space-y-4">
              {[
                { step: '01', title: 'Add your courses', desc: 'Enter your courses, professors, exam dates, and weekly schedule. Takes 2 minutes.' },
                { step: '02', title: 'Upload your materials', desc: 'Drop in lecture PDFs, slides, and notes. Syllo reads, indexes, and understands them.' },
                { step: '03', title: 'Let AI build your plan', desc: 'Syllo scores every task by urgency, importance, and difficulty — then builds your schedule.' },
                { step: '04', title: 'Study smarter every day', desc: 'Chat with your AI tutor, take quizzes from your notes, and track real progress.' },
              ].map((s, i) => (
                <div key={s.step} className="flex gap-5 relative">
                  <div className="w-10 h-10 rounded-full bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center text-xs font-black text-indigo-400 shrink-0 relative z-10">
                    {i + 1}
                  </div>
                  <div className="flex-1 bg-white/[0.02] border border-white/8 rounded-2xl p-5 sm:ml-0">
                    <div className="font-bold text-white mb-1">{s.title}</div>
                    <div className="text-sm text-white/40 leading-relaxed">{s.desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── TESTIMONIAL ── */}
      <section className="py-16 px-5">
        <div className="max-w-3xl mx-auto">
          <div className="grid sm:grid-cols-3 gap-4">
            {[
              { quote: "Syllo told me exactly which chapter to study the night before my biochemistry exam. I passed.", name: "Layla K.", major: "Medicine, Year 3" },
              { quote: "Panic Mode is genius. I had 4 exams in 5 days and it built me a survival plan in seconds.", name: "Omar R.", major: "Engineering, Year 2" },
              { quote: "Finally an app that actually understands my course material, not just my calendar.", name: "Sara M.", major: "Law, Year 1" },
            ].map((t, i) => (
              <div key={i} className="bg-white/[0.02] border border-white/8 rounded-2xl p-5">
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

      {/* ── CTA ── */}
      <section className="py-28 px-5">
        <div className="max-w-2xl mx-auto text-center relative">
          <div className="absolute inset-0 bg-indigo-500/5 blur-3xl rounded-full" />
          <div className="relative">
            <div className="w-16 h-16 bg-indigo-500 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-2xl shadow-indigo-500/40">
              <svg width="28" height="28" viewBox="0 0 32 32" fill="none">
                <path d="M8 20L16 8L24 20" stroke="white" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M11 17h10" stroke="white" strokeWidth="3" strokeLinecap="round"/>
                <circle cx="16" cy="25" r="2.5" fill="white"/>
              </svg>
            </div>
            <h2 className="text-4xl sm:text-5xl font-black text-white mb-4 tracking-tight">
              Your best semester<br />starts now.
            </h2>
            <p className="text-white/40 mb-10 text-lg">Free forever for students. No credit card. No limits.</p>
            <Link
              href="/signup"
              className="inline-flex items-center gap-2 bg-indigo-500 hover:bg-indigo-400 text-white px-10 py-4 rounded-xl font-bold text-base transition-all shadow-2xl shadow-indigo-500/30 hover:shadow-indigo-500/50 group"
            >
              Create my free account
              <ArrowRight size={18} className="group-hover:translate-x-0.5 transition-transform" />
            </Link>
          </div>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer className="border-t border-white/5 py-8 px-5">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-indigo-500 rounded-lg flex items-center justify-center">
              <svg width="12" height="12" viewBox="0 0 32 32" fill="none">
                <path d="M8 20L16 8L24 20" stroke="white" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
            <span className="text-sm font-bold text-white">Syllo</span>
            <span className="text-xs text-white/20 ml-1">· Academic OS</span>
          </div>
          <p className="text-xs text-white/20">© 2026 Syllo. Built for students, by students.</p>
          <div className="flex gap-5">
            <Link href="/login" className="text-xs text-white/30 hover:text-white/60 transition-colors">Sign in</Link>
            <Link href="/signup" className="text-xs text-white/30 hover:text-white/60 transition-colors">Sign up</Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
