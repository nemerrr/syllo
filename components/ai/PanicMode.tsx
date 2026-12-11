'use client'

import { useState } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { AlertTriangle, CheckCircle2, Clock, XCircle, Loader2, Zap } from 'lucide-react'

interface PanicPlan {
  assessment: string
  availableHours: number
  workloadHours: number
  canFinishEverything: boolean
  priorities: Array<{
    rank: number
    title: string
    course: string
    reason: string
    hours: number
  }>
  droppedItems: string[]
  emergencySchedule: Array<{
    time: string
    task: string
    duration: number
    priority: 'critical' | 'high' | 'medium'
  }>
  recoveryMessage: string
}

const SITUATIONS = [
  { id: 'exam_tomorrow', label: 'Exam tomorrow', icon: '📝' },
  { id: 'multiple_deadlines', label: 'Multiple deadlines tonight', icon: '⏰' },
  { id: 'behind_on_everything', label: "I'm behind on everything", icon: '😰' },
  { id: 'assignment_due_tonight', label: 'Assignment due in hours', icon: '🔥' },
  { id: 'missed_week', label: 'Missed a whole week of class', icon: '😱' },
]

interface PanicModeProps {
  compact?: boolean
}

export default function PanicMode({ compact }: PanicModeProps) {
  const [open, setOpen] = useState(false)
  const [selectedSituation, setSelectedSituation] = useState('')
  const [loading, setLoading] = useState(false)
  const [plan, setPlan] = useState<PanicPlan | null>(null)
  const [step, setStep] = useState<'select' | 'result'>('select')

  async function handlePanic() {
    if (!selectedSituation) return
    setLoading(true)

    try {
      const res = await fetch('/api/panic', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ situation: selectedSituation, localTime: new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true }) }),
      })
      const data = await res.json()
      if (!res.ok || data.error) {
        setPlan({
          assessment: data.error === 'daily_limit'
            ? `You've reached your daily credit limit. ${data.plan === 'free' ? 'Upgrade to Plus for more.' : 'Resets at midnight.'}`
            : (data.error || 'Failed to generate plan. Please try again.'),
          availableHours: 0,
          workloadHours: 0,
          canFinishEverything: false,
          priorities: [],
          droppedItems: [],
          emergencySchedule: [],
          recoveryMessage: 'Take a breath. You can do this.',
        })
      } else {
        setPlan(data)
      }
      setStep('result')
    } catch {
      setPlan({
        assessment: 'Could not analyze your situation. Please check your API keys.',
        availableHours: 0,
        workloadHours: 0,
        canFinishEverything: false,
        priorities: [],
        droppedItems: [],
        emergencySchedule: [],
        recoveryMessage: 'Take a breath. You can do this.'
      })
      setStep('result')
    } finally {
      setLoading(false)
    }
  }

  function reset() {
    setStep('select')
    setPlan(null)
    setSelectedSituation('')
  }

  const priorityColor = {
    critical: 'bg-red-500/10 border-red-500/20 text-red-300',
    high: 'bg-amber-500/10 border-amber-500/20 text-amber-300',
    medium: 'bg-zinc-800 border-zinc-700 text-zinc-300',
  }

  return (
    <>
      {/* Panic Button */}
      {compact ? (
        <button
          onClick={() => setOpen(true)}
          aria-label="Panic Mode"
          className="flex items-center justify-center w-10 h-10 lg:w-auto lg:h-auto lg:gap-2 lg:px-2.5 lg:py-2.5 bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 hover:border-red-500/50 rounded-lg text-red-400 text-xs font-medium transition-all duration-200 group"
        >
          <AlertTriangle size={14} className="group-hover:animate-pulse shrink-0" />
          <span className="hidden lg:inline">PANIC MODE</span>
        </button>
      ) : (
        <button
          onClick={() => setOpen(true)}
          className="fixed bottom-24 right-6 lg:bottom-8 z-30 flex items-center gap-2 px-4 py-3 bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 hover:border-red-500/50 rounded-full text-red-400 text-sm font-medium transition-all duration-200 group"
        >
          <AlertTriangle size={14} className="group-hover:animate-pulse" />
          <span>PANIC MODE</span>
        </button>
      )}

      <Dialog open={open} onOpenChange={(o) => { if (!o) reset(); setOpen(o) }}>
        <DialogContent>
          {step === 'select' && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2 text-red-400">
                  <AlertTriangle size={20} />
                  Academic Emergency
                </DialogTitle>
              </DialogHeader>
              <p className="text-zinc-400 text-sm mb-4">
                What&apos;s your current situation? I&apos;ll create an emergency plan based on your actual deadlines and workload.
              </p>
              <div className="space-y-2 mb-6">
                {SITUATIONS.map(s => (
                  <button
                    key={s.id}
                    onClick={() => setSelectedSituation(s.id)}
                    className={`w-full flex items-center gap-3 p-3.5 rounded-xl border text-left transition-all ${
                      selectedSituation === s.id
                        ? 'bg-red-500/10 border-red-500/40 text-red-300'
                        : 'bg-zinc-800/50 border-zinc-700 text-zinc-300 hover:border-zinc-600'
                    }`}
                  >
                    <span className="text-xl">{s.icon}</span>
                    <span className="font-medium text-sm">{s.label}</span>
                  </button>
                ))}
              </div>
              <Button
                onClick={handlePanic}
                disabled={!selectedSituation || loading}
                className="w-full bg-red-500 hover:bg-red-600 text-white gap-2"
                size="lg"
              >
                {loading ? (
                  <><Loader2 size={16} className="animate-spin" /> Analyzing your situation...</>
                ) : (
                  <><Zap size={16} /> Generate Emergency Plan</>
                )}
              </Button>
            </>
          )}

          {step === 'result' && plan && (
            <div className="space-y-4 max-h-[70svh] overflow-y-auto overscroll-contain pr-1">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  {plan.canFinishEverything ? (
                    <><CheckCircle2 size={20} className="text-emerald-400" /> You can handle this</>
                  ) : (
                    <><AlertTriangle size={20} className="text-amber-400" /> Triage mode activated</>
                  )}
                </DialogTitle>
              </DialogHeader>

              {/* Assessment */}
              <div className="p-3.5 bg-zinc-800/50 rounded-xl border border-zinc-700 text-sm text-zinc-300">
                {plan.assessment}
              </div>

              {/* Hours overview */}
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-center">
                  <div className="text-xl font-bold text-emerald-400">{plan.availableHours}h</div>
                  <div className="text-xs text-emerald-400/70">Available</div>
                </div>
                <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-xl text-center">
                  <div className="text-xl font-bold text-red-400">{plan.workloadHours}h</div>
                  <div className="text-xs text-red-400/70">Workload</div>
                </div>
              </div>

              {/* Priorities */}
              {plan.priorities.length > 0 && (
                <div>
                  <h4 className="text-xs font-semibold text-zinc-400 uppercase tracking-wide mb-2">Priority Order</h4>
                  <div className="space-y-2">
                    {plan.priorities.map(p => (
                      <div key={p.rank} className="flex items-start gap-3 p-3 bg-zinc-800/30 border border-zinc-800 rounded-xl">
                        <div className="w-6 h-6 rounded-full bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-xs font-bold text-indigo-400 flex-shrink-0">
                          {p.rank}
                        </div>
                        <div className="flex-1">
                          <div className="text-sm font-medium text-zinc-200">{p.title}</div>
                          <div className="text-xs text-zinc-500">{p.course} · {p.hours}h needed</div>
                          <div className="text-xs text-zinc-400 mt-0.5">{p.reason}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Emergency Schedule */}
              {plan.emergencySchedule.length > 0 && (
                <div>
                  <h4 className="text-xs font-semibold text-zinc-400 uppercase tracking-wide mb-2">Emergency Schedule</h4>
                  <div className="space-y-1.5">
                    {plan.emergencySchedule.map((block, i) => (
                      <div key={i} className={`flex items-center gap-3 p-2.5 rounded-lg border text-sm ${priorityColor[block.priority]}`}>
                        <Clock size={13} />
                        <span className="font-medium w-16 flex-shrink-0">{block.time}</span>
                        <span className="flex-1 truncate">{block.task}</span>
                        <span className="text-xs opacity-70">{block.duration}m</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Dropped items */}
              {plan.droppedItems.length > 0 && (
                <div>
                  <h4 className="text-xs font-semibold text-zinc-400 uppercase tracking-wide mb-2">Deprioritizing Tonight</h4>
                  <div className="space-y-1">
                    {plan.droppedItems.map((item, i) => (
                      <div key={i} className="flex items-center gap-2 text-sm text-zinc-500">
                        <XCircle size={13} className="text-zinc-600" />
                        {item}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Recovery message */}
              <div className="p-3.5 bg-indigo-500/5 border border-indigo-500/20 rounded-xl text-sm text-indigo-300">
                {plan.recoveryMessage}
              </div>

              <Button variant="outline" onClick={reset} className="w-full">
                Back to situation select
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
