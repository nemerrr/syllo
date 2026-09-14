import Link from 'next/link'
import { Brain, Zap, Calendar, Shield, ChevronRight, Clock, FileText, Target } from 'lucide-react'

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white dark:bg-zinc-950 overflow-x-hidden">

      {/* ── NAVBAR ── */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-white/80 dark:bg-zinc-950/80 backdrop-blur-md border-b border-zinc-200/80 dark:border-zinc-800/50">
        <div className="max-w-6xl mx-auto px-5 h-14 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-7 h-7 bg-indigo-500 rounded-lg flex items-center justify-center">
              <svg width="16" height="16" viewBox="0 0 32 32" fill="none">
                <path d="M8 20L16 8L24 20" stroke="white" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M11 17h10" stroke="white" strokeWidth="3" strokeLinecap="round"/>
                <circle cx="16" cy="25" r="2.5" fill="white"/>
              </svg>
            </div>
            <span className="font-bold text-zinc-900 dark:text-white text-sm tracking-tight">Syllo</span>
          </Link>
          <div className="flex items-center gap-3">
            <Link href="/login" className="text-sm text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors hidden sm:block">
              Sign in
            </Link>
            <Link href="/signup" className="bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 hover:bg-zinc-700 dark:hover:bg-zinc-100 px-4 py-2 rounded-lg text-sm font-semibold transition-colors">
              Get started free
            </Link>
          </div>
        </div>
      </header>

      {/* ── HERO ── */}
      <section className="pt-32 pb-20 px-5">
        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-500/20 rounded-full px-4 py-1.5 text-xs font-semibold mb-8 tracking-wide uppercase">
            <Zap size={11} />
            AI-Powered Academic OS
          </div>

          <h1 className="text-5xl sm:text-6xl lg:text-7xl font-black text-zinc-900 dark:text-white leading-[1.02] tracking-tight mb-6">
            Your academic life,
            <br />
            <span className="text-indigo-500">intelligently organized.</span>
          </h1>

          <p className="text-lg sm:text-xl text-zinc-500 dark:text-zinc-400 leading-relaxed max-w-2xl mx-auto mb-10">
            Syllo understands your courses, deadlines, and study material —
            then tells you exactly what to do next.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              href="/signup"
              className="w-full sm:w-auto bg-indigo-500 hover:bg-indigo-600 active:bg-indigo-700 text-white px-8 py-3.5 rounded-xl font-bold text-base transition-all flex items-center justify-center gap-2 shadow-lg shadow-indigo-500/25"
            >
              Build my Syllo
              <ChevronRight size={18} />
            </Link>
            <Link
              href="/login"
              className="w-full sm:w-auto border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:border-zinc-300 dark:hover:border-zinc-600 px-8 py-3.5 rounded-xl font-semibold text-base transition-colors flex items-center justify-center"
            >
              Sign in
            </Link>
          </div>
        </div>
      </section>

      {/* ── SIGNATURE FEATURE ── */}
      <section className="py-16 px-5 bg-zinc-50 dark:bg-zinc-900/30">
        <div className="max-w-4xl mx-auto">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl overflow-hidden shadow-xl">
            <div className="px-6 py-4 border-b border-zinc-100 dark:border-zinc-800 flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-red-400" />
              <div className="w-3 h-3 rounded-full bg-yellow-400" />
              <div className="w-3 h-3 rounded-full bg-green-400" />
              <span className="ml-3 text-xs text-zinc-400 dark:text-zinc-500 font-mono">syllo.app — dashboard</span>
            </div>
            <div className="p-6">
              <div className="flex items-center gap-2 mb-2">
                <Zap size={14} className="text-indigo-500" />
                <span className="text-xs font-bold text-indigo-500 uppercase tracking-wider">AI Priority Engine</span>
              </div>
              <h3 className="text-xl font-bold text-zinc-900 dark:text-white mb-4">What should I do now?</h3>
              <div className="bg-indigo-50 dark:bg-indigo-500/5 border border-indigo-100 dark:border-indigo-500/20 rounded-xl p-4 mb-4">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <div className="text-xs font-bold text-indigo-500 uppercase mb-1">Exam Prep</div>
                    <div className="text-lg font-bold text-zinc-900 dark:text-white">Pharmacology Final</div>
                    <div className="text-sm text-zinc-500">PHA 301</div>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-black text-indigo-500">94</div>
                    <div className="text-xs text-zinc-400">priority score</div>
                  </div>
                </div>
                <div className="flex gap-4 text-sm text-zinc-500">
                  <span className="flex items-center gap-1"><Clock size={12} /> 45 min</span>
                  <span className="flex items-center gap-1"><Calendar size={12} /> 3 days left</span>
                </div>
              </div>
              <div className="text-sm text-zinc-500 dark:text-zinc-400 border-l-2 border-zinc-200 dark:border-zinc-700 pl-3 mb-4">
                Your exam is in 3 days, you are weakest in drug metabolism, and Chapter 8 is a prerequisite for tomorrow&apos;s material.
              </div>
              <div className="bg-indigo-500 text-white text-sm font-bold py-2.5 rounded-lg text-center">
                Start Study Session →
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── FEATURES ── */}
      <section className="py-20 px-5">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-3xl sm:text-4xl font-black text-zinc-900 dark:text-white mb-3 tracking-tight">
              Everything you need to succeed
            </h2>
            <p className="text-zinc-500 dark:text-zinc-400 text-lg">Built for serious students who want real results.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              {
                icon: Brain,
                color: 'bg-indigo-50 dark:bg-indigo-500/10 text-indigo-500',
                title: 'AI Academic Agent',
                desc: 'Ask "what should I study now?" and get an intelligent answer based on your real deadlines, progress, and weak areas.',
              },
              {
                icon: Zap,
                color: 'bg-red-50 dark:bg-red-500/10 text-red-500',
                title: 'Panic Mode',
                desc: 'Behind on everything? Get an emergency recovery plan in seconds — realistic, prioritized, and compassionate.',
              },
              {
                icon: FileText,
                color: 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-500',
                title: 'Course Knowledge Base',
                desc: 'Upload PDFs, slides, and notes. Ask your AI tutor anything — it cites the exact page from your material.',
              },
              {
                icon: Calendar,
                color: 'bg-amber-50 dark:bg-amber-500/10 text-amber-500',
                title: 'Intelligent Planner',
                desc: 'Study sessions scheduled around your availability. Automatically adjusts when you miss one — no punishment.',
              },
              {
                icon: Target,
                color: 'bg-purple-50 dark:bg-purple-500/10 text-purple-500',
                title: 'Quiz Generator',
                desc: 'Generate quizzes from your uploaded course material. Track your weak topics and improve your exam readiness.',
              },
              {
                icon: Shield,
                color: 'bg-cyan-50 dark:bg-cyan-500/10 text-cyan-500',
                title: 'Completely Private',
                desc: 'Your academic materials belong to you. Row-level security ensures only you can ever access your data.',
              },
            ].map(f => (
              <div key={f.title} className="bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6 hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors">
                <div className={`w-10 h-10 ${f.color} rounded-xl flex items-center justify-center mb-4`}>
                  <f.icon size={18} />
                </div>
                <h3 className="font-bold text-zinc-900 dark:text-white mb-2">{f.title}</h3>
                <p className="text-sm text-zinc-500 dark:text-zinc-400 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── HOW IT WORKS ── */}
      <section className="py-20 px-5 bg-zinc-50 dark:bg-zinc-900/30">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-3xl sm:text-4xl font-black text-zinc-900 dark:text-white mb-3 tracking-tight">
            From chaos to clarity in minutes
          </h2>
          <p className="text-zinc-500 dark:text-zinc-400 mb-12">Set up once, use every day.</p>

          <div className="space-y-4 text-left">
            {[
              { step: '01', title: 'Add your courses', desc: 'Enter your courses, professors, exam dates, and weekly schedule.' },
              { step: '02', title: 'Upload your materials', desc: 'Drop in your lecture PDFs, slides, and notes. Syllo reads and indexes them.' },
              { step: '03', title: 'Let AI build your plan', desc: 'Syllo calculates priorities and generates a realistic daily study schedule.' },
              { step: '04', title: 'Study with AI support', desc: 'Ask your AI tutor anything. Get quizzes, summaries, and explanations from your own material.' },
            ].map(s => (
              <div key={s.step} className="flex gap-4 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5">
                <div className="text-2xl font-black text-zinc-200 dark:text-zinc-700 w-10 shrink-0">{s.step}</div>
                <div>
                  <div className="font-bold text-zinc-900 dark:text-white mb-1">{s.title}</div>
                  <div className="text-sm text-zinc-500 dark:text-zinc-400">{s.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="py-24 px-5">
        <div className="max-w-xl mx-auto text-center">
          <div className="w-16 h-16 bg-indigo-500 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg shadow-indigo-500/30">
            <svg width="28" height="28" viewBox="0 0 32 32" fill="none">
              <path d="M8 20L16 8L24 20" stroke="white" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M11 17h10" stroke="white" strokeWidth="3" strokeLinecap="round"/>
              <circle cx="16" cy="25" r="2.5" fill="white"/>
            </svg>
          </div>
          <h2 className="text-4xl font-black text-zinc-900 dark:text-white mb-3 tracking-tight">
            Start today.
          </h2>
          <p className="text-zinc-500 dark:text-zinc-400 mb-8 text-lg">Free to use. No credit card required.</p>
          <Link
            href="/signup"
            className="inline-flex items-center gap-2 bg-indigo-500 hover:bg-indigo-600 text-white px-10 py-4 rounded-xl font-bold text-base transition-all shadow-lg shadow-indigo-500/25"
          >
            Build my Syllo
            <ChevronRight size={18} />
          </Link>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer className="border-t border-zinc-200 dark:border-zinc-800 py-8 px-5">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 bg-indigo-500 rounded flex items-center justify-center">
              <svg width="11" height="11" viewBox="0 0 32 32" fill="none">
                <path d="M8 20L16 8L24 20" stroke="white" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
            <span className="text-sm font-bold text-zinc-900 dark:text-white">Syllo</span>
          </div>
          <p className="text-xs text-zinc-400">Your academic life, intelligently organized.</p>
          <div className="flex gap-4">
            <Link href="/login" className="text-xs text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300">Sign in</Link>
            <Link href="/signup" className="text-xs text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300">Sign up</Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
