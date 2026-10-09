import Link from 'next/link'
import { ArrowRight, Check, Upload, MessageSquare, Zap, Brain, FileText, TrendingUp, Calendar, AlertTriangle, Clock } from 'lucide-react'
import { SylloMark } from '@/components/ui/SylloLogo'

export default function LandingPage() {
  return (
    <div className="relative min-h-screen bg-[#050508] text-white" style={{ overflowX: 'hidden' }}>


      {/* ── NAVBAR ── */}
      <header className="fixed top-0 left-0 right-0 z-40 border-b border-white/[0.05]"
        style={{ background: 'rgba(5,5,8,0.98)', paddingTop: 'env(safe-area-inset-top, 0px)' }}>
        <div className="max-w-5xl mx-auto px-5 h-14 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <SylloMark size={24} />
            <span className="font-black text-white text-sm tracking-tight">Syllo</span>
          </Link>
          <nav className="hidden sm:flex items-center gap-6 text-sm text-white/35">
            <a href="#how-it-works" className="hover:text-white transition-colors">How it works</a>
            <a href="#pricing" className="hover:text-white transition-colors">Pricing</a>
          </nav>
          <div className="flex items-center gap-2">
            <Link href="/login" className="text-sm text-white/35 hover:text-white transition-colors hidden sm:block px-3 py-2">
              Sign in
            </Link>
            <Link href="/signup" className="bg-indigo-500 hover:bg-indigo-400 text-white px-4 py-2 rounded-xl text-sm font-bold transition-all">
              Get started
            </Link>
          </div>
        </div>
      </header>

      {/* ── HERO ── */}
      <section className="relative px-5 pt-28 sm:pt-40 pb-10 sm:pb-20">
        <div className="max-w-2xl mx-auto text-center">

          {/* Badge */}
          <div className="inline-flex items-center gap-2 border border-indigo-500/20 rounded-full px-4 py-1.5 text-xs font-medium text-indigo-300/60 mb-6"
            style={{ background: 'rgba(99,102,241,0.07)' }}>
            <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-pulse" />
            <span className="hidden sm:inline">Pharmacy · Business · Engineering · Medicine · Law · CS</span>
            <span className="sm:hidden">Built for every university student</span>
          </div>

          <h1 className="text-[2.4rem] sm:text-6xl font-black text-white leading-[1.08] tracking-[-0.03em] mb-4">
            Your AI study assistant<br />
            <span style={{ background: 'linear-gradient(135deg, #818cf8 0%, #a78bfa 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              for university.
            </span>
          </h1>

          <p className="text-white/40 text-[15px] sm:text-lg leading-relaxed mb-2 max-w-sm sm:max-w-lg mx-auto">
            Upload your lectures. Ask questions. Generate quizzes. Build your study plan.
          </p>
          <p className="text-white/20 text-xs sm:text-sm mb-8 sm:mb-10">Built for students. Powered by your course material.</p>

          <div className="flex flex-col items-center gap-3">
            <Link
              href="/signup"
              className="inline-flex items-center gap-2.5 bg-indigo-500 hover:bg-indigo-400 text-white px-8 py-4 rounded-2xl font-bold text-base transition-all group w-full sm:w-auto justify-center"
              style={{ boxShadow: '0 0 0 1px rgba(99,102,241,0.3), 0 16px 40px -10px rgba(99,102,241,0.35)' }}
            >
              Start studying free
              <ArrowRight size={16} className="group-hover:translate-x-0.5 transition-transform" />
            </Link>
            <Link href="/login" className="text-sm text-white/30 hover:text-white/60 transition-colors py-1">
              Already have an account? Sign in
            </Link>
          </div>
        </div>

        {/* Mobile: feature chips */}
        <div className="sm:hidden mt-10 flex flex-wrap justify-center gap-2 px-2">
          {[
            { icon: Brain, label: 'AI Tutor', color: 'text-indigo-400', bg: 'rgba(99,102,241,0.08)', border: 'rgba(99,102,241,0.18)' },
            { icon: Zap, label: 'Panic Mode', color: 'text-red-400', bg: 'rgba(244,63,94,0.08)', border: 'rgba(244,63,94,0.18)' },
            { icon: FileText, label: 'Revision Sheets', color: 'text-violet-400', bg: 'rgba(139,92,246,0.08)', border: 'rgba(139,92,246,0.18)' },
            { icon: Calendar, label: 'Study Planner', color: 'text-emerald-400', bg: 'rgba(16,185,129,0.08)', border: 'rgba(16,185,129,0.18)' },
            { icon: TrendingUp, label: 'Progress', color: 'text-amber-400', bg: 'rgba(245,158,11,0.08)', border: 'rgba(245,158,11,0.18)' },
            { icon: MessageSquare, label: 'Quiz Generator', color: 'text-blue-400', bg: 'rgba(59,130,246,0.08)', border: 'rgba(59,130,246,0.18)' },
          ].map(({ icon: Icon, label, color, bg, border }) => (
            <div key={label} className="flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-semibold"
              style={{ background: bg, border: `1px solid ${border}` }}>
              <Icon size={12} className={color} />
              <span className={color}>{label}</span>
            </div>
          ))}
        </div>

        {/* Desktop: AI Chat Mockup */}
        <div className="hidden sm:block max-w-2xl mx-auto mt-16 relative">
          <div className="relative rounded-2xl overflow-hidden border border-white/[0.07]"
            style={{ background: 'rgba(10,10,16,0.97)', boxShadow: '0 40px 80px -20px rgba(0,0,0,0.9)' }}>
            {/* Top bar — desktop only styling */}
            <div className="flex items-center gap-2 px-4 py-3 border-b border-white/[0.05]"
              style={{ background: 'rgba(15,15,22,0.8)' }}>
              <div className="w-2 h-2 rounded-full bg-white/10" />
              <div className="w-2 h-2 rounded-full bg-white/10" />
              <div className="w-2 h-2 rounded-full bg-white/10" />
              <div className="flex-1 mx-3 h-5 rounded-md flex items-center px-3" style={{ background: 'rgba(255,255,255,0.03)' }}>
                <span className="text-[10px] text-white/15">syllolb.vercel.app/ai</span>
              </div>
            </div>
            {/* Chat */}
            <div className="p-5 sm:p-6 space-y-4">
              <div className="flex items-center gap-2.5 px-3 py-2 rounded-xl w-fit"
                style={{ background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.15)' }}>
                <FileText size={12} className="text-indigo-400" />
                <span className="text-[11px] text-indigo-300/70">Business Law — Chapter 4.pdf</span>
              </div>
              <div className="flex justify-end">
                <div className="bg-indigo-500 text-white text-sm rounded-2xl rounded-tr-sm px-4 py-2.5 max-w-[78%]">
                  Explain consideration in simple terms.
                </div>
              </div>
              <div className="flex gap-3">
                <div className="w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold text-zinc-300 shrink-0 mt-1 border border-zinc-700" style={{ background: 'rgba(40,40,50,1)' }}>AI</div>
                <div className="text-sm rounded-2xl rounded-tl-sm px-4 py-3.5 leading-relaxed border border-zinc-700/40 flex-1" style={{ background: 'rgba(25,25,35,1)', color: 'rgba(210,210,225,1)' }}>
                  <p className="font-semibold text-white mb-2">Consideration — Simple Explanation</p>
                  <p className="text-xs text-zinc-300 mb-2">Consideration is something of value exchanged between parties. Without it, there&apos;s no valid contract.</p>
                  <div className="space-y-1.5 text-xs text-zinc-400">
                    <div>→ <strong className="text-zinc-200">Promise for a promise</strong> — &quot;I&apos;ll pay you $100 if you fix my car.&quot;</div>
                    <div>→ <strong className="text-zinc-200">Must be real</strong> — past acts don&apos;t count as consideration.</div>
                    <div>→ <strong className="text-zinc-200">Doesn&apos;t need to be equal</strong> — courts don&apos;t judge the fairness.</div>
                  </div>
                  <p className="text-[11px] text-indigo-400/60 mt-3">Want practice questions on this topic?</p>
                </div>
              </div>
              <div className="flex items-center gap-2 opacity-30">
                <div className="flex-1 h-9 rounded-xl border border-white/[0.06] flex items-center px-4" style={{ background: 'rgba(255,255,255,0.02)' }}>
                  <span className="text-xs text-white/20">Ask about your course material...</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── HOW IT WORKS ── */}
      <section id="how-it-works" className="py-16 sm:py-24 px-5 border-t border-white/[0.04]">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-2xl sm:text-4xl font-black text-white tracking-tight mb-3">
              Everything from your lectures.
            </h2>
            <p className="text-white/30 text-sm sm:text-base max-w-sm mx-auto">Upload once. Ask anything. Never study blind again.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            {[
              { icon: Upload, label: '01', title: 'Upload your PDF', desc: 'Lecture slides, textbook chapters, notes — any format' },
              { icon: MessageSquare, label: '02', title: 'Ask Syllo', desc: 'Question from the material, concept you don\'t understand' },
              { icon: Brain, label: '03', title: 'Get an explanation', desc: 'Clear answer grounded in your own course content' },
              { icon: Zap, label: '04', title: 'Generate a quiz', desc: 'Practice questions from the same material, instantly' },
            ].map((step, i) => (
              <div key={step.title} className="relative">
                <div className="rounded-2xl p-4 border border-white/[0.07] h-full"
                  style={{ background: 'rgba(12,12,18,0.8)' }}>
                  <div className="flex items-center gap-2 mb-3">
                    <step.icon size={14} className="text-indigo-400" />
                    <span className="text-[10px] font-bold text-indigo-400/50">{step.label}</span>
                  </div>
                  <h3 className="text-sm font-bold text-white mb-1">{step.title}</h3>
                  <p className="text-xs text-white/30 leading-relaxed">{step.desc}</p>
                </div>
                {i < 3 && <div className="hidden sm:block absolute top-1/2 -right-2 w-4 h-px bg-white/10" />}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── AI TUTOR ── */}
      <section className="py-16 sm:py-20 px-5 border-t border-white/[0.04]">
        <div className="max-w-5xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
            <div>
              <div className="text-xs font-bold text-indigo-400/60 uppercase tracking-widest mb-3">AI Tutor</div>
              <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight mb-4">
                Ask questions from your own lectures.
              </h2>
              <p className="text-white/35 text-sm leading-relaxed mb-6">
                Upload your PDFs and slides. Syllo reads them and answers your questions with explanations grounded in your actual course material — not generic internet content.
              </p>
              <div className="space-y-2.5">
                {['Answers based on your uploaded notes', 'Explains concepts step by step', 'Works for every subject'].map(f => (
                  <div key={f} className="flex items-center gap-2.5 text-sm text-white/50">
                    <Check size={13} className="text-indigo-400 shrink-0" />
                    {f}
                  </div>
                ))}
              </div>
            </div>
            {/* Chat UI */}
            <div className="rounded-2xl overflow-hidden border border-white/[0.07]" style={{ background: 'rgba(10,10,16,0.97)' }}>
              <div className="px-4 py-3 border-b border-white/[0.05] flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-indigo-500" />
                <span className="text-xs text-white/30 font-medium">Syllo AI Tutor</span>
              </div>
              <div className="p-4 space-y-3">
                <div className="flex justify-end">
                  <div className="bg-indigo-500 text-white text-xs rounded-2xl rounded-tr-sm px-3 py-2 max-w-[75%]">
                    What&apos;s the difference between tort and breach of contract?
                  </div>
                </div>
                <div className="flex gap-2">
                  <div className="w-6 h-6 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center text-[9px] font-bold text-zinc-400 shrink-0 mt-0.5">AI</div>
                  <div className="rounded-2xl rounded-tl-sm px-3 py-2.5 text-xs leading-relaxed border border-zinc-700/30" style={{ background: 'rgba(25,25,35,1)', color: 'rgba(200,200,215,1)' }}>
                    <strong className="text-white">Tort:</strong> a civil wrong independent of a contract. You can sue even without an agreement.<br /><br />
                    <strong className="text-white">Breach of contract:</strong> only applies when a valid contract exists and one party fails to perform.<br /><br />
                    <span className="text-zinc-500 text-[10px]">Key difference: the source of the obligation.</span>
                  </div>
                </div>
                <div className="flex justify-end">
                  <div className="bg-indigo-500 text-white text-xs rounded-2xl rounded-tr-sm px-3 py-2 max-w-[70%]">
                    Give me 3 practice questions on this.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── PANIC MODE (SIGNATURE FEATURE) ── */}
      <section className="py-16 sm:py-20 px-5 border-t border-white/[0.04]">
        <div className="max-w-5xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
            {/* Panic Mode UI */}
            <div className="order-2 lg:order-1">
              <div className="rounded-2xl overflow-hidden border border-red-500/15"
                style={{ background: 'rgba(10,10,16,0.97)', boxShadow: '0 0 0 1px rgba(244,63,94,0.07)' }}>
                <div className="px-4 py-3 border-b border-red-500/10 flex items-center gap-2"
                  style={{ background: 'rgba(244,63,94,0.05)' }}>
                  <AlertTriangle size={13} className="text-red-400" />
                  <span className="text-xs font-bold text-red-400">PANIC MODE — Emergency Plan</span>
                </div>
                <div className="p-4 space-y-3">
                  <div className="flex items-center justify-between p-3 rounded-xl border border-red-500/10"
                    style={{ background: 'rgba(244,63,94,0.05)' }}>
                    <div>
                      <div className="text-xs font-bold text-white">EXAM — Monday 9:00 AM</div>
                      <div className="text-[10px] text-white/30 mt-0.5">Business Law — 6 chapters</div>
                    </div>
                    <div className="text-right">
                      <div className="text-lg font-black text-red-400">14h</div>
                      <div className="text-[10px] text-red-400/50">remaining</div>
                    </div>
                  </div>
                  <div className="text-[10px] font-bold text-white/30 uppercase tracking-widest">Your emergency schedule</div>
                  {[
                    { time: '19:00', task: 'Chapters 1–2 · Core concepts', color: 'text-red-400', dot: 'bg-red-500' },
                    { time: '20:30', task: 'Chapters 3–4 · Case studies', color: 'text-amber-400', dot: 'bg-amber-500' },
                    { time: '22:00', task: 'Practice quiz · All chapters', color: 'text-amber-400', dot: 'bg-amber-500' },
                    { time: '23:00', task: 'Revision sheet review', color: 'text-emerald-400', dot: 'bg-emerald-500' },
                    { time: '08:00', task: 'Quick review · Key terms', color: 'text-emerald-400', dot: 'bg-emerald-500' },
                  ].map(b => (
                    <div key={b.time} className="flex items-center gap-3 p-2 rounded-lg" style={{ background: 'rgba(255,255,255,0.02)' }}>
                      <Clock size={11} className="text-white/20 shrink-0" />
                      <span className="text-[11px] font-bold text-white/40 w-10 shrink-0">{b.time}</span>
                      <span className="text-xs text-white/60 flex-1">{b.task}</span>
                      <div className={`w-1.5 h-1.5 rounded-full ${b.dot} shrink-0`} />
                    </div>
                  ))}
                  <div className="p-3 rounded-xl border border-indigo-500/15 text-xs text-indigo-300/60" style={{ background: 'rgba(99,102,241,0.05)' }}>
                    Focus on chapters 3–4 — highest weight in past exams.
                  </div>
                </div>
              </div>
            </div>

            <div className="order-1 lg:order-2">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full mb-4 text-xs font-bold text-red-400/70"
                style={{ background: 'rgba(244,63,94,0.08)', border: '1px solid rgba(244,63,94,0.15)' }}>
                <AlertTriangle size={11} />
                Panic Mode
              </div>
              <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight mb-4">
                Exam tomorrow?<br />
                <span className="text-red-400">Don&apos;t panic. Let Syllo<br />build the plan.</span>
              </h2>
              <p className="text-white/35 text-sm leading-relaxed mb-6">
                One tap. Syllo looks at your actual deadlines, how many chapters you haven&apos;t studied, and what time you have left — then builds an hour-by-hour emergency schedule.
              </p>
              <div className="space-y-2.5">
                {[
                  'Based on your real exams and courses',
                  'Tells you what to skip and what to prioritize',
                  'Works even with 6 hours left',
                ].map(f => (
                  <div key={f} className="flex items-center gap-2.5 text-sm text-white/50">
                    <div className="w-1.5 h-1.5 rounded-full bg-red-500 shrink-0" />
                    {f}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── QUIZ GENERATOR ── */}
      <section className="py-16 sm:py-20 px-5 border-t border-white/[0.04]">
        <div className="max-w-5xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
            <div>
              <div className="text-xs font-bold text-violet-400/60 uppercase tracking-widest mb-3">Quiz Generator</div>
              <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight mb-4">
                Test yourself on your own material.
              </h2>
              <p className="text-white/35 text-sm leading-relaxed mb-6">
                Active recall is the most effective study technique. Syllo generates practice questions directly from your uploaded lectures — so you&apos;re tested on exactly what your professor taught.
              </p>
              <div className="space-y-2.5">
                {['Multiple choice, true/false, short answer', 'Adjustable difficulty', 'Score tracked over time'].map(f => (
                  <div key={f} className="flex items-center gap-2.5 text-sm text-white/50">
                    <Check size={13} className="text-violet-400 shrink-0" />
                    {f}
                  </div>
                ))}
              </div>
            </div>

            {/* Quiz card UI */}
            <div className="rounded-2xl overflow-hidden border border-white/[0.07]" style={{ background: 'rgba(10,10,16,0.97)' }}>
              <div className="px-4 py-3 border-b border-white/[0.05] flex items-center justify-between">
                <span className="text-xs text-white/30 font-medium">Practice Quiz · Business Law</span>
                <span className="text-[10px] text-violet-400/60 font-bold">2 / 5</span>
              </div>
              <div className="p-4 space-y-3">
                <p className="text-sm font-semibold text-white leading-relaxed">
                  Which of the following is NOT a valid remedy for breach of contract?
                </p>
                {[
                  { label: 'A', text: 'Compensatory damages', correct: false, selected: false },
                  { label: 'B', text: 'Criminal prosecution', correct: false, selected: true },
                  { label: 'C', text: 'Specific performance', correct: false, selected: false },
                  { label: 'D', text: 'Rescission of contract', correct: false, selected: false },
                ].map(opt => (
                  <div key={opt.label}
                    className="flex items-center gap-3 p-3 rounded-xl border text-xs transition-all"
                    style={{
                      background: opt.selected ? 'rgba(239,68,68,0.08)' : 'rgba(255,255,255,0.02)',
                      borderColor: opt.selected ? 'rgba(239,68,68,0.25)' : 'rgba(255,255,255,0.05)',
                      color: opt.selected ? '#fca5a5' : 'rgba(160,160,175,1)',
                    }}>
                    <span className="w-5 h-5 rounded-full flex items-center justify-center font-bold text-[10px] shrink-0"
                      style={{ background: opt.selected ? 'rgba(239,68,68,0.15)' : 'rgba(255,255,255,0.04)', color: opt.selected ? '#f87171' : 'rgba(100,100,120,1)' }}>
                      {opt.label}
                    </span>
                    {opt.text}
                  </div>
                ))}
                <div className="p-3 rounded-xl border border-red-500/15 text-xs text-red-300/70 leading-relaxed"
                  style={{ background: 'rgba(239,68,68,0.05)' }}>
                  <strong className="text-red-300">Incorrect.</strong> Breach of contract is a civil matter — it doesn&apos;t result in criminal prosecution. The correct remedies are compensatory damages, specific performance, or rescission.
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── OTHER FEATURES (compact) ── */}
      <section className="py-16 sm:py-20 px-5 border-t border-white/[0.04]">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-10">
            <h2 className="text-xl sm:text-3xl font-black text-white tracking-tight mb-2">Everything you need to survive university.</h2>
            <p className="text-white/25 text-sm">Upload your lectures. Ask Syllo anything. Organize your deadlines. Know exactly what to study next.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              {
                icon: FileText,
                color: 'text-indigo-400',
                bg: 'rgba(99,102,241,0.06)',
                border: 'rgba(99,102,241,0.12)',
                title: 'Revision Sheets',
                desc: 'Generate a full exam revision sheet from your notes in seconds — key concepts, definitions, practice questions.',
              },
              {
                icon: Calendar,
                color: 'text-emerald-400',
                bg: 'rgba(16,185,129,0.06)',
                border: 'rgba(16,185,129,0.12)',
                title: 'Study Planner',
                desc: 'Your schedule built around real deadlines. See exactly what to study today — no more guessing where to start.',
              },
              {
                icon: TrendingUp,
                color: 'text-amber-400',
                bg: 'rgba(245,158,11,0.06)',
                border: 'rgba(245,158,11,0.12)',
                title: 'Progress Tracking',
                desc: 'Quiz scores, study hours, assignment status — across all your courses. Know where you stand before it\'s too late.',
              },
            ].map(f => (
              <div key={f.title} className="rounded-2xl p-5 border" style={{ background: f.bg, borderColor: f.border }}>
                <f.icon size={16} className={`${f.color} mb-3`} />
                <h3 className="font-bold text-white mb-1.5 text-sm">{f.title}</h3>
                <p className="text-xs text-white/30 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── PRICING ── */}
      <section id="pricing" className="py-16 sm:py-24 px-5 border-t border-white/[0.04]">
        <div className="max-w-2xl mx-auto">
          <div className="text-center mb-10">
            <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight mb-2">
              Simple, student-friendly pricing.
            </h2>
            <p className="text-white/25 text-sm">No surprise bills. You control how much AI you use.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Free */}
            <div className="rounded-2xl border border-white/[0.08] p-6" style={{ background: 'rgba(12,12,18,0.9)' }}>
              <div className="mb-5">
                <div className="text-xs font-bold text-white/25 uppercase tracking-widest mb-1">Free</div>
                <div className="text-4xl font-black text-white">$0</div>
                <div className="text-xs text-white/20 mt-1">forever, no credit card</div>
              </div>
              <div className="space-y-2.5 mb-7">
                {[
                  '10 AI questions per day',
                  '5 quiz generations / month',
                  '1 document upload',
                  'AI Tutor (chat)',
                  'Study planner',
                  'Deadline tracker',
                ].map(f => (
                  <div key={f} className="flex items-center gap-2.5 text-xs text-white/40">
                    <div className="w-4 h-4 rounded-full flex items-center justify-center shrink-0"
                      style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)' }}>
                      <Check size={8} className="text-white/40" />
                    </div>
                    {f}
                  </div>
                ))}
              </div>
              <Link href="/signup"
                className="w-full flex items-center justify-center py-3 rounded-xl text-sm font-bold text-white/50 border border-white/[0.08] hover:border-white/15 hover:text-white/70 transition-all">
                Start for free
              </Link>
            </div>

            {/* Plus */}
            <div className="relative rounded-2xl overflow-hidden border border-indigo-500/25 p-6"
              style={{ background: 'rgba(8,8,14,0.99)', boxShadow: '0 0 0 1px rgba(99,102,241,0.06), 0 20px 40px -10px rgba(99,102,241,0.18)' }}>
              <div className="absolute top-3 right-3">
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                  style={{ background: 'rgba(99,102,241,0.18)', color: '#818cf8', border: '1px solid rgba(99,102,241,0.25)' }}>
                  MOST POPULAR
                </span>
              </div>
              <div className="mb-5">
                <div className="text-xs font-bold text-indigo-400/70 uppercase tracking-widest mb-1">Syllo Pro</div>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-4xl font-black text-white">$5.99</span>
                  <span className="text-white/25 text-sm">/ month</span>
                </div>
                <div className="text-xs text-white/20 mt-1">Cancel anytime</div>
              </div>
              <div className="space-y-2.5 mb-7">
                {[
                  '150 AI questions per day',
                  '30 quiz generations / month',
                  '2 GB lecture storage',
                  'Everything in Free',
                  'PDF & slide upload (unlimited)',
                  'Quiz generator',
                  'Revision sheets',
                  'Panic Mode',
                  'Progress tracking',
                ].map(f => (
                  <div key={f} className="flex items-center gap-2.5 text-xs text-white/55">
                    <div className="w-4 h-4 rounded-full flex items-center justify-center shrink-0"
                      style={{ background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.22)' }}>
                      <Check size={8} className="text-indigo-400" />
                    </div>
                    {f}
                  </div>
                ))}
              </div>
              <Link
                href="/signup"
                className="w-full flex items-center justify-center gap-2 text-white py-3.5 rounded-xl font-bold text-sm transition-all group"
                style={{ background: 'linear-gradient(135deg, #6366f1 0%, #7c3aed 100%)', boxShadow: '0 8px 20px -4px rgba(99,102,241,0.3)' }}
              >
                Start Pro
                <ArrowRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
              </Link>
              <p className="text-center text-[10px] text-white/15 mt-3">No credit card needed to sign up</p>
            </div>
          </div>
        </div>
      </section>

      {/* ── FINAL CTA ── */}
      <section className="py-16 sm:py-24 px-5 border-t border-white/[0.04]">
        <div className="max-w-xl mx-auto text-center">
          <h2 className="text-2xl sm:text-4xl font-black text-white tracking-tight mb-4">
            Ready to study smarter?
          </h2>
          <p className="text-white/30 text-sm mb-8 leading-relaxed">
            Join students who upload their lectures, ask questions, and walk into exams prepared.
          </p>
          <Link
            href="/signup"
            className="inline-flex items-center gap-2.5 bg-indigo-500 hover:bg-indigo-400 text-white px-8 py-4 rounded-2xl font-bold text-base transition-all group"
            style={{ boxShadow: '0 0 0 1px rgba(99,102,241,0.3), 0 16px 40px -10px rgba(99,102,241,0.3)' }}
          >
            Start studying free
            <ArrowRight size={16} className="group-hover:translate-x-0.5 transition-transform" />
          </Link>
          <p className="text-xs text-white/15 mt-4">Free forever · No credit card required</p>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer className="border-t border-white/[0.05] py-10 px-5">
        <div className="max-w-5xl mx-auto">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-8 mb-10">
            {/* Brand */}
            <div className="col-span-2 sm:col-span-1">
              <div className="flex items-center gap-2 mb-3">
                <SylloMark size={20} />
                <span className="font-black text-white text-sm">Syllo</span>
              </div>
              <p className="text-xs text-white/20 leading-relaxed max-w-[160px]">
                Your AI academic assistant. Built for university students.
              </p>
            </div>
            {/* Product */}
            <div>
              <div className="text-[10px] font-bold text-white/20 uppercase tracking-widest mb-3">Product</div>
              <div className="space-y-2">
                {[
                  { href: '/dashboard', label: 'AI Tutor' },
                  { href: '/tools', label: 'Study Tools' },
                  { href: '/schedule', label: 'Planner' },
                  { href: '#pricing', label: 'Pricing' },
                ].map(l => (
                  <Link key={l.href} href={l.href} className="block text-xs text-white/25 hover:text-white/60 transition-colors">{l.label}</Link>
                ))}
              </div>
            </div>
            {/* Support */}
            <div>
              <div className="text-[10px] font-bold text-white/20 uppercase tracking-widest mb-3">Support</div>
              <div className="space-y-2">
                <a href="https://wa.me/96171813883" target="_blank" rel="noopener noreferrer"
                  className="block text-xs text-green-400/40 hover:text-green-400/80 transition-colors">
                  WhatsApp
                </a>
                <a href="mailto:support@syllo.app" className="block text-xs text-white/25 hover:text-white/60 transition-colors">Contact</a>
              </div>
            </div>
            {/* Legal */}
            <div>
              <div className="text-[10px] font-bold text-white/20 uppercase tracking-widest mb-3">Legal</div>
              <div className="space-y-2">
                <Link href="/privacy" className="block text-xs text-white/25 hover:text-white/60 transition-colors">Privacy</Link>
                <Link href="/terms" className="block text-xs text-white/25 hover:text-white/60 transition-colors">Terms</Link>
              </div>
            </div>
          </div>
          <div className="border-t border-white/[0.05] pt-6 flex flex-col sm:flex-row items-center justify-between gap-3">
            <p className="text-[11px] text-white/15">© 2026 Syllo. All rights reserved.</p>
            <div className="flex items-center gap-4">
              <Link href="/login" className="text-xs text-white/20 hover:text-white/50 transition-colors">Sign in</Link>
              <Link href="/signup" className="text-xs text-white/20 hover:text-white/50 transition-colors">Sign up</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}
