import Link from 'next/link'
import { GraduationCap, Brain, BookOpen, Zap, Calendar, TrendingUp, ArrowRight, CheckCircle2 } from 'lucide-react'

const features = [
  {
    icon: Brain,
    title: 'AI Tutor Grounded in Your Material',
    description: 'Ask questions and get answers sourced directly from your lecture notes, textbooks, and slides — not just generic knowledge.',
    color: 'text-indigo-400',
    bg: 'bg-indigo-500/10',
  },
  {
    icon: Zap,
    title: 'Smart Priority Engine',
    description: 'Every morning, AI analyzes your deadlines, exam weights, and workload to tell you exactly what to work on next.',
    color: 'text-amber-400',
    bg: 'bg-amber-500/10',
  },
  {
    icon: Calendar,
    title: 'Adaptive Study Planner',
    description: 'Your study plan adapts when you miss sessions, fall behind, or gain new deadlines. No more stale schedules.',
    color: 'text-emerald-400',
    bg: 'bg-emerald-500/10',
  },
  {
    icon: BookOpen,
    title: 'Knowledge Base Per Course',
    description: 'Upload PDFs, DOCX files, and lecture notes. UniPilot indexes everything and makes it searchable and queryable.',
    color: 'text-violet-400',
    bg: 'bg-violet-500/10',
  },
  {
    icon: TrendingUp,
    title: 'Progress Tracking',
    description: 'Track assignment completion, quiz scores, and topic mastery. Identify weak areas before exams.',
    color: 'text-pink-400',
    bg: 'bg-pink-500/10',
  },
  {
    icon: GraduationCap,
    title: 'Panic Mode',
    description: 'Behind on everything the night before an exam? Panic Mode creates a realistic emergency plan — what to do, what to skip.',
    color: 'text-red-400',
    bg: 'bg-red-500/10',
  },
]

const howItWorks = [
  { step: '01', title: 'Add your courses', desc: 'Set up each course with its difficulty, professor, and target grade.' },
  { step: '02', title: 'Upload your materials', desc: 'Drop in your lecture notes, textbooks, and slides. We index everything.' },
  { step: '03', title: 'Add deadlines & exams', desc: 'Track assignments, exams, and their weights so we can prioritize correctly.' },
  { step: '04', title: 'Let AI guide your studies', desc: 'Every day, get a personalized answer to "what should I do right now?"' },
]

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      {/* Nav */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-zinc-950/90 backdrop-blur-sm border-b border-zinc-800/50">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 bg-indigo-500 rounded-lg flex items-center justify-center">
              <GraduationCap size={14} className="text-white" />
            </div>
            <span className="font-bold text-zinc-100">UniPilot</span>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/login" className="text-sm text-zinc-400 hover:text-zinc-200 transition-colors px-3 py-2">
              Sign in
            </Link>
            <Link
              href="/signup"
              className="text-sm font-medium bg-indigo-500 hover:bg-indigo-600 text-white px-4 py-2 rounded-lg transition-colors"
            >
              Get started free
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="pt-32 pb-20 px-6">
        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-indigo-500/10 border border-indigo-500/20 rounded-full text-xs text-indigo-400 mb-8">
            <div className="w-1.5 h-1.5 rounded-full bg-indigo-400" />
            AI-Powered Academic OS
          </div>

          <h1 className="text-5xl lg:text-7xl font-bold tracking-tight mb-6 leading-none">
            Your university.{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-violet-400">
              Finally under control.
            </span>
          </h1>

          <p className="text-xl text-zinc-400 max-w-2xl mx-auto mb-10 leading-relaxed">
            UniPilot is an AI-powered academic operating system that tells you what to study, answers questions from your own materials, and keeps you ahead of every deadline.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              href="/signup"
              className="inline-flex items-center gap-2 px-8 py-4 bg-indigo-500 hover:bg-indigo-600 text-white font-semibold rounded-xl text-lg transition-all active:scale-[0.98]"
            >
              Build My UniPilot
              <ArrowRight size={18} />
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 px-8 py-4 border border-zinc-700 hover:border-zinc-600 text-zinc-300 hover:text-zinc-100 font-medium rounded-xl text-lg transition-colors"
            >
              Sign in
            </Link>
          </div>

          <div className="flex items-center justify-center gap-6 mt-8 text-sm text-zinc-500">
            {['Free to start', 'No credit card', 'Works with all universities'].map(item => (
              <div key={item} className="flex items-center gap-1.5">
                <CheckCircle2 size={13} className="text-emerald-500" />
                {item}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Product preview */}
      <section className="px-6 pb-20">
        <div className="max-w-5xl mx-auto">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
            <div className="flex items-center gap-1.5 px-4 py-3 border-b border-zinc-800">
              <div className="w-3 h-3 rounded-full bg-red-500/50" />
              <div className="w-3 h-3 rounded-full bg-amber-500/50" />
              <div className="w-3 h-3 rounded-full bg-emerald-500/50" />
              <span className="ml-2 text-xs text-zinc-600">unipilot.app/dashboard</span>
            </div>
            <div className="p-8 grid grid-cols-3 gap-4">
              {/* Fake dashboard preview */}
              <div className="col-span-2 space-y-3">
                <div className="h-6 w-48 bg-zinc-800 rounded-lg" />
                <div className="p-4 bg-zinc-800/50 border border-zinc-700/50 rounded-xl">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-5 h-5 bg-indigo-500 rounded" />
                    <div className="h-4 w-40 bg-zinc-700 rounded" />
                  </div>
                  <div className="space-y-2">
                    {[1,2,3].map(i => <div key={i} className="h-3 bg-zinc-700 rounded" style={{ width: `${85 - i * 12}%` }} />)}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {[1,2,3,4].map(i => (
                    <div key={i} className="h-14 bg-zinc-800/50 border border-zinc-700/50 rounded-xl p-3 flex items-center gap-2">
                      <div className="w-7 h-7 bg-zinc-700 rounded-lg" />
                      <div className="space-y-1">
                        <div className="h-3 w-16 bg-zinc-700 rounded" />
                        <div className="h-2 w-12 bg-zinc-800 rounded" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="space-y-3">
                {[1,2,3].map(i => (
                  <div key={i} className="p-3 bg-zinc-800/50 border border-zinc-700/50 rounded-xl">
                    <div className="h-3 w-20 bg-zinc-700 rounded mb-2" />
                    <div className="space-y-1.5">
                      <div className="h-2.5 w-full bg-zinc-700 rounded" />
                      <div className="h-2.5 w-4/5 bg-zinc-800 rounded" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="px-6 py-20 border-t border-zinc-800/50">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-zinc-100 mb-4">Everything you need to excel</h2>
            <p className="text-zinc-400 max-w-xl mx-auto">Built for university students who take academics seriously.</p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map(feature => (
              <div key={feature.title} className="p-6 bg-zinc-900 border border-zinc-800 rounded-2xl hover:border-zinc-700 transition-colors">
                <div className={`w-10 h-10 ${feature.bg} rounded-xl flex items-center justify-center mb-4`}>
                  <feature.icon size={20} className={feature.color} />
                </div>
                <h3 className="font-semibold text-zinc-100 mb-2">{feature.title}</h3>
                <p className="text-zinc-400 text-sm leading-relaxed">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="px-6 py-20 border-t border-zinc-800/50">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-zinc-100 mb-4">Up and running in minutes</h2>
          </div>
          <div className="space-y-4">
            {howItWorks.map((step) => (
              <div key={step.step} className="flex items-start gap-6 p-6 bg-zinc-900 border border-zinc-800 rounded-2xl">
                <div className="text-3xl font-bold text-zinc-700 w-10 flex-shrink-0">{step.step}</div>
                <div>
                  <h3 className="font-semibold text-zinc-100 mb-1">{step.title}</h3>
                  <p className="text-zinc-400 text-sm">{step.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="px-6 py-20 border-t border-zinc-800/50">
        <div className="max-w-2xl mx-auto text-center">
          <h2 className="text-4xl font-bold text-zinc-100 mb-4">
            Stop drowning in deadlines.
          </h2>
          <p className="text-zinc-400 mb-8 text-lg">
            Join students who use UniPilot to stay ahead of their coursework.
          </p>
          <Link
            href="/signup"
            className="inline-flex items-center gap-2 px-10 py-4 bg-indigo-500 hover:bg-indigo-600 text-white font-semibold rounded-xl text-lg transition-all"
          >
            Build My UniPilot
            <ArrowRight size={18} />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-zinc-800/50 px-6 py-8">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-indigo-500 rounded flex items-center justify-center">
              <GraduationCap size={12} className="text-white" />
            </div>
            <span className="text-sm font-medium text-zinc-400">UniPilot</span>
          </div>
          <p className="text-xs text-zinc-600">Your academic operating system.</p>
        </div>
      </footer>
    </div>
  )
}
