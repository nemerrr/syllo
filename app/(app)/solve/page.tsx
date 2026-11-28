'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Camera, Send, Loader2, RotateCcw, X, ImageIcon, Lightbulb, Eraser,
  Zap, GraduationCap, Play, Pause, SkipBack, SkipForward,
  Volume2, VolumeX, Crown, ChevronRight,
} from 'lucide-react'
import ReactMarkdown from 'react-markdown'
import remarkMath from 'remark-math'
import remarkGfm from 'remark-gfm'
import rehypeKatex from 'rehype-katex'
import Link from 'next/link'
import 'katex/dist/katex.min.css'

// ── Graph renderer ──
function GraphCanvas({ data }: { data: { equations: string[]; xRange: number[]; yRange: number[]; title?: string } }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const W = canvas.width
    const H = canvas.height
    const [xMin, xMax] = data.xRange || [-10, 10]
    const [yMin, yMax] = data.yRange || [-10, 10]
    const toX = (x: number) => ((x - xMin) / (xMax - xMin)) * W
    const toY = (y: number) => H - ((y - yMin) / (yMax - yMin)) * H

    ctx.fillStyle = '#1a1a2e'
    ctx.fillRect(0, 0, W, H)

    ctx.strokeStyle = '#252545'
    ctx.lineWidth = 1
    for (let x = Math.ceil(xMin); x <= xMax; x++) { ctx.beginPath(); ctx.moveTo(toX(x), 0); ctx.lineTo(toX(x), H); ctx.stroke() }
    for (let y = Math.ceil(yMin); y <= yMax; y++) { ctx.beginPath(); ctx.moveTo(0, toY(y)); ctx.lineTo(W, toY(y)); ctx.stroke() }

    ctx.strokeStyle = '#4b5563'
    ctx.lineWidth = 1.5
    if (yMin <= 0 && yMax >= 0) { ctx.beginPath(); ctx.moveTo(0, toY(0)); ctx.lineTo(W, toY(0)); ctx.stroke() }
    if (xMin <= 0 && xMax >= 0) { ctx.beginPath(); ctx.moveTo(toX(0), 0); ctx.lineTo(toX(0), H); ctx.stroke() }

    ctx.fillStyle = '#6b7280'
    ctx.font = '11px system-ui'
    ctx.textAlign = 'center'
    for (let x = Math.ceil(xMin); x <= xMax; x++) { if (x === 0) continue; ctx.fillText(String(x), toX(x), (yMin <= 0 && yMax >= 0 ? toY(0) + 16 : H - 4)) }
    ctx.textAlign = 'right'
    for (let y = Math.ceil(yMin); y <= yMax; y++) { if (y === 0) continue; ctx.fillText(String(y), (xMin <= 0 && xMax >= 0 ? toX(0) - 6 : 20), toY(y) + 4) }

    const colors = ['#818cf8', '#34d399', '#fb923c', '#f472b6', '#38bdf8']
    data.equations.forEach((eq, eqIdx) => {
      ctx.strokeStyle = colors[eqIdx % colors.length]
      ctx.lineWidth = 2.5
      ctx.beginPath()
      let started = false
      const evalExpr = (expr: string, x: number): number | null => {
        try {
          // Reject expressions with anything beyond safe math characters
          if (!/^[0-9x+\-*/().^, a-z]+$/i.test(expr)) return null
          const s = expr.replace(/\^/g, '**').replace(/sqrt\(/g, 'Math.sqrt(').replace(/abs\(/g, 'Math.abs(').replace(/sin\(/g, 'Math.sin(').replace(/cos\(/g, 'Math.cos(').replace(/tan\(/g, 'Math.tan(').replace(/log\(/g, 'Math.log(').replace(/ln\(/g, 'Math.log(').replace(/pi/g, 'Math.PI').replace(/e(?![a-z])/g, 'Math.E')
          // After substitution, only allow Math.*, numbers, operators, parens, x
          if (/[a-zA-Z_$]/.test(s.replace(/Math\.\w+/g, '').replace(/x/g, ''))) return null
          // eslint-disable-next-line no-new-func
          const r = new Function('x', `"use strict"; return ${s}`)(x)
          return typeof r === 'number' && isFinite(r) ? r : null
        } catch { return null }
      }
      for (let i = 0; i <= 600; i++) {
        const x = xMin + (i / 600) * (xMax - xMin)
        const y = evalExpr(eq, x)
        if (y === null || y < yMin - 5 || y > yMax + 5) { started = false; continue }
        if (!started) { ctx.moveTo(toX(x), toY(y)); started = true } else { ctx.lineTo(toX(x), toY(y)) }
      }
      ctx.stroke()
    })

    if (data.equations.length > 0) {
      ctx.font = '12px system-ui'
      data.equations.forEach((eq, i) => {
        ctx.fillStyle = colors[i % colors.length]
        ctx.fillRect(12, 14 + i * 20, 16, 3)
        ctx.fillStyle = '#d1d5db'
        ctx.textAlign = 'left'
        ctx.fillText(`y = ${eq}`, 34, 18 + i * 20)
      })
    }
  }, [data])

  return (
    <div className="my-5 rounded-xl overflow-hidden border border-indigo-500/20">
      <canvas ref={canvasRef} width={560} height={340} className="w-full" />
    </div>
  )
}

// ── Example problems ──
const EXAMPLES = [
  { label: 'Contract Law', problem: 'A offers to sell his car for $5,000. B says "I\'ll pay $4,500." A refuses. Can B still accept the original $5,000 offer?', icon: '\u2696\uFE0F' },
  { label: 'Tort Law', problem: 'A store owner fails to clean a spill for 3 hours. A customer slips and breaks their arm. Analyze the negligence elements.', icon: '\uD83C\uDFDB\uFE0F' },
  { label: 'Business Law', problem: 'Two partners start a business with no written agreement. One partner signs a $50,000 lease. Is the other partner liable?', icon: '\uD83D\uDCCB' },
  { label: 'Accounting', problem: 'A company buys equipment for $120,000 with a 10-year useful life and $20,000 salvage value. Calculate annual straight-line depreciation.', icon: '\uD83D\uDCCA' },
  { label: 'Math', problem: 'Solve x\u00B2 - 5x + 6 = 0', icon: '\uD83D\uDCD0' },
  { label: 'Economics', problem: 'If price elasticity of demand is -2.5 and price increases by 10%, what happens to quantity demanded and total revenue?', icon: '\uD83D\uDCB9' },
]

// ── Parse solution into steps for teaching mode ──
function parseSteps(text: string): string[] {
  const parts = text.split(/(?=###\s)/)
  return parts.filter(p => p.trim())
}

// ── Strip markdown/latex for TTS ──
function stripForTTS(text: string): string {
  return text
    .replace(/###?\s+/g, '')
    .replace(/\$\$[^$]+\$\$/g, ' the equation ')
    .replace(/\$[^$]+\$/g, ' the expression ')
    .replace(/```[\s\S]*?```/g, '')
    .replace(/\\boxed\{[^}]+\}/g, 'the final answer')
    .replace(/\*\*/g, '')
    .replace(/[#*_`]/g, '')
    .trim()
}

// ── Speed labels ──
const SPEEDS = [1, 1.5, 2] as const

export default function SolvePage() {
  const [problem, setProblem] = useState('')
  const [loading, setLoading] = useState(false)
  const [displayText, setDisplayText] = useState('')
  const [done, setDone] = useState(false)
  const [photoBase64, setPhotoBase64] = useState('')
  const [photoPreview, setPhotoPreview] = useState('')
  const [photoMime, setPhotoMime] = useState('')

  // Mode + Credits
  const [mode, setMode] = useState<'quick' | 'teaching'>('quick')
  const [credits, setCredits] = useState<{ used: number; limit: number; plan: string; remaining: number } | null>(null)
  const [showUpgrade, setShowUpgrade] = useState(false)

  // Teaching mode
  const [steps, setSteps] = useState<string[]>([])
  const [currentStep, setCurrentStep] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1)
  const [preparingLesson, setPreparingLesson] = useState(false)

  // Voice
  const [voiceEnabled, setVoiceEnabled] = useState(false)
  const [audioPlaying, setAudioPlaying] = useState(false)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const audioCacheRef = useRef<Map<number, string>>(new Map())

  const photoRef = useRef<HTMLInputElement>(null)
  const boardRef = useRef<HTMLDivElement>(null)
  const cursorRef = useRef<HTMLDivElement>(null)
  const autoAdvanceRef = useRef<NodeJS.Timeout | null>(null)
  const isPlayingRef = useRef(false)
  const stepsRef = useRef<string[]>([])

  // Keep refs in sync with state
  useEffect(() => { isPlayingRef.current = isPlaying }, [isPlaying])
  useEffect(() => { stepsRef.current = steps }, [steps])

  // Fetch credits on mount
  useEffect(() => {
    fetch('/api/ai/credits')
      .then(r => r.json())
      .then(data => setCredits(data))
      .catch(() => {})
  }, [])

  const refreshCredits = useCallback(() => {
    fetch('/api/ai/credits')
      .then(r => r.json())
      .then(data => setCredits(data))
      .catch(() => {})
  }, [])

  // Auto-scroll board
  useEffect(() => {
    if (boardRef.current && displayText) {
      boardRef.current.scrollTop = boardRef.current.scrollHeight
    }
  }, [displayText])

  useEffect(() => {
    cursorRef.current?.scrollIntoView({ block: 'nearest' })
  }, [displayText])

  // Teaching mode: update displayText when currentStep changes
  useEffect(() => {
    if (mode === 'teaching' && done && steps.length > 0) {
      setDisplayText(steps.slice(0, currentStep + 1).join('\n\n'))
    }
  }, [currentStep, mode, done, steps])

  // Teaching mode: auto-advance
  useEffect(() => {
    if (autoAdvanceRef.current) {
      clearTimeout(autoAdvanceRef.current)
      autoAdvanceRef.current = null
    }

    if (!isPlaying || mode !== 'teaching' || !done || steps.length === 0) return
    if (currentStep >= steps.length - 1) {
      setIsPlaying(false)
      return
    }

    // If voice is playing, wait for it to finish (handled in audio onended)
    if (voiceEnabled && audioPlaying) return

    const stepText = steps[currentStep] || ''
    const baseDelay = Math.max(3000, stepText.length * 25)
    const delay = baseDelay / playbackSpeed

    autoAdvanceRef.current = setTimeout(() => {
      setCurrentStep(prev => Math.min(prev + 1, steps.length - 1))
    }, delay)

    return () => {
      if (autoAdvanceRef.current) clearTimeout(autoAdvanceRef.current)
    }
  }, [isPlaying, currentStep, steps, playbackSpeed, mode, done, voiceEnabled, audioPlaying])

  // Voice: play TTS for current step in teaching mode
  useEffect(() => {
    if (!voiceEnabled || mode !== 'teaching' || !done || !steps[currentStep]) return

    const stepText = stripForTTS(steps[currentStep])
    if (!stepText || stepText.length < 5) return

    const cached = audioCacheRef.current.get(currentStep)
    if (cached) {
      playAudio(cached)
    } else {
      fetch('/api/ai/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: stepText.slice(0, 4000) }),
      })
        .then(r => r.blob())
        .then(blob => {
          const url = URL.createObjectURL(blob)
          audioCacheRef.current.set(currentStep, url)
          playAudio(url)
        })
        .catch(() => {})
    }

    // Pre-fetch next step audio
    const nextIdx = currentStep + 1
    if (nextIdx < steps.length && !audioCacheRef.current.has(nextIdx)) {
      const nextText = stripForTTS(steps[nextIdx])
      if (nextText && nextText.length >= 5) {
        fetch('/api/ai/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: nextText.slice(0, 4000) }),
        })
          .then(r => r.blob())
          .then(blob => {
            audioCacheRef.current.set(nextIdx, URL.createObjectURL(blob))
          })
          .catch(() => {})
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentStep, voiceEnabled, mode, done])

  function playAudio(url: string) {
    if (audioRef.current) audioRef.current.pause()
    const audio = new Audio(url)
    audioRef.current = audio
    setAudioPlaying(true)
    audio.onended = () => {
      setAudioPlaying(false)
      // Use refs to avoid stale closures
      if (isPlayingRef.current) {
        setCurrentStep(prev => Math.min(prev + 1, stepsRef.current.length - 1))
      }
    }
    audio.play().catch(() => setAudioPlaying(false))
  }

  // Cleanup audio on unmount
  useEffect(() => {
    return () => {
      if (audioRef.current) audioRef.current.pause()
    }
  }, [])

  const solve = useCallback(async (inputProblem?: string) => {
    const p = inputProblem || problem
    if (!p.trim() && !photoBase64) return

    setLoading(true)
    setDisplayText('')
    setDone(false)
    setSteps([])
    setCurrentStep(0)
    setIsPlaying(false)
    setShowUpgrade(false)
    setPreparingLesson(mode === 'teaching')
    audioCacheRef.current.clear()
    if (audioRef.current) audioRef.current.pause()

    try {
      const res = await fetch('/api/ai/solve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          problem: p,
          imageBase64: photoBase64 || undefined,
          mimeType: photoMime || undefined,
          mode,
        }),
      })

      if (res.status === 429) {
        const data = await res.json()
        if (data.error === 'daily_limit') {
          setShowUpgrade(true)
          setLoading(false)
          setPreparingLesson(false)
          refreshCredits()
          return
        }
      }

      if (!res.ok || !res.body) {
        const errData = await res.json().catch(() => ({}))
        if (errData.error === 'daily_limit') {
          setShowUpgrade(true)
          refreshCredits()
        } else {
          setDisplayText('Failed to solve. Please try again.')
        }
        setLoading(false)
        setDone(true)
        setPreparingLesson(false)
        return
      }

      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''
      let fullText = ''

      while (true) {
        const { done: streamDone, value } = await reader.read()
        if (streamDone) break
        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() || ''
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const json = JSON.parse(line.slice(6))
              if (json.type === 'text' && json.content) {
                fullText += json.content
                if (mode === 'quick') {
                  setDisplayText(fullText)
                }
              }
              if (json.type === 'done') {
                if (mode === 'teaching') {
                  const parsed = parseSteps(fullText)
                  setSteps(parsed)
                  setCurrentStep(0)
                  setDisplayText(parsed[0] || fullText)
                  setPreparingLesson(false)
                }
                setDone(true)
              }
            } catch { /* ignore */ }
          }
        }
      }

      refreshCredits()
    } catch {
      setDisplayText('Connection error. Please try again.')
      setPreparingLesson(false)
    }

    setLoading(false)
    if (mode === 'quick') setDone(true)
  }, [problem, photoBase64, photoMime, mode, refreshCredits])

  function handlePhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    e.target.value = ''
    setPhotoPreview(URL.createObjectURL(file))
    setPhotoMime(file.type)
    const reader = new FileReader()
    reader.onload = (ev) => {
      const dataUrl = ev.target?.result as string
      setPhotoBase64(dataUrl.split(',')[1])
    }
    reader.readAsDataURL(file)
  }

  function reset() {
    setProblem('')
    setDisplayText('')
    setDone(false)
    setPhotoBase64('')
    setPhotoPreview('')
    setPhotoMime('')
    setSteps([])
    setCurrentStep(0)
    setIsPlaying(false)
    setPreparingLesson(false)
    setShowUpgrade(false)
    audioCacheRef.current.clear()
    if (audioRef.current) audioRef.current.pause()
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    solve()
  }

  function goToStep(step: number) {
    const clamped = Math.max(0, Math.min(step, steps.length - 1))
    setCurrentStep(clamped)
    if (audioRef.current) audioRef.current.pause()
  }

  const isActive = loading || displayText.length > 0 || preparingLesson
  const isTeachingActive = mode === 'teaching' && done && steps.length > 0
  const creditPercent = credits ? Math.min(100, (credits.used / credits.limit) * 100) : 0
  const isLowCredits = credits ? credits.remaining <= 5 && credits.plan !== 'pro' : false

  return (
    <div className="flex flex-col app-page-mobile">

      {/* ── Credit pill (top-right) ── */}
      {credits && credits.plan !== 'pro' && (
        <div className="flex justify-end px-3 pt-2 shrink-0">
          <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-medium backdrop-blur-sm ${
            isLowCredits
              ? 'border-amber-500/30 bg-amber-500/10 text-amber-300'
              : 'border-white/10 bg-white/5 text-zinc-400'
          }`}>
            <div className="w-16 h-1.5 rounded-full bg-white/10 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  isLowCredits ? 'bg-amber-400' : 'bg-indigo-400'
                }`}
                style={{ width: `${creditPercent}%` }}
              />
            </div>
            <span>{credits.remaining}/{credits.limit}</span>
          </div>
        </div>
      )}

      {/* ── Upgrade modal ── */}
      <AnimatePresence>
        {showUpgrade && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-6"
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="w-full max-w-sm rounded-2xl border border-white/10 bg-[#13132b] p-6 text-center"
            >
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center mx-auto mb-4">
                <Crown size={24} className="text-white" />
              </div>
              <h3 className="text-xl font-bold text-white mb-2">
                You&apos;ve hit your daily limit
              </h3>
              <p className="text-sm text-zinc-400 mb-1">
                {credits?.plan === 'pro' ? 'Unlimited credits' : `${credits?.used || 0}/${credits?.limit || 100} credits used today`}
              </p>

              {/* Pricing */}
              <div className="flex items-center justify-center gap-2 mb-1 mt-4">
                <span className="text-sm text-zinc-500 line-through">$49.99/mo</span>
                <span className="text-2xl font-black text-white">$20/mo</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/25">
                  60% OFF
                </span>
              </div>
              <p className="text-xs text-zinc-500 mb-5">
                Unlimited AI credits · All Pro features included
              </p>

              <div className="space-y-2 text-left mb-6">
                {['Unlimited credits for solves & chat', 'Teaching Mode + AI voice', 'Quiz, revision sheets, Panic Mode'].map(f => (
                  <div key={f} className="flex items-center gap-2 text-sm text-zinc-300">
                    <div className="w-5 h-5 rounded-full bg-indigo-500/20 flex items-center justify-center shrink-0">
                      <ChevronRight size={12} className="text-indigo-400" />
                    </div>
                    {f}
                  </div>
                ))}
              </div>

              <Link
                href="/settings?upgrade=1"
                className="block w-full py-3 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 text-white font-semibold text-sm hover:from-indigo-400 hover:to-violet-500 transition-all text-center"
              >
                Get Pro — $20/month
              </Link>
              <button
                onClick={() => setShowUpgrade(false)}
                className="mt-3 text-xs text-zinc-500 hover:text-zinc-400 transition-colors"
              >
                Maybe later
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Board area ── */}
      <div
        ref={boardRef}
        className="flex-1 overflow-y-auto relative"
        style={{
          background: 'linear-gradient(180deg, #0d0d1a 0%, #111128 100%)',
        }}
      >
        <div
          className="absolute inset-0 pointer-events-none opacity-[0.04]"
          style={{
            backgroundImage: 'linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)',
            backgroundSize: '40px 40px',
          }}
        />

        <div className="relative z-10 max-w-3xl mx-auto px-5 sm:px-8 py-6">

          {/* Empty state */}
          <AnimatePresence>
            {!isActive && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.3 }}
              >
                {/* Hero */}
                <div className="text-center pt-8 pb-6">
                  <motion.div
                    className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-indigo-500/20 bg-indigo-500/5 mb-6"
                    animate={{ opacity: [0.7, 1, 0.7] }}
                    transition={{ duration: 3, repeat: Infinity }}
                  >
                    <div className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-pulse" />
                    <span className="text-xs font-medium text-indigo-300">AI-Powered Live Solver</span>
                  </motion.div>

                  <h1 className="text-3xl sm:text-4xl font-black text-white mb-3 tracking-tight">
                    Live Solve
                  </h1>
                  <p className="text-sm text-zinc-400 max-w-md mx-auto leading-relaxed">
                    Type a question or snap a photo. Watch AI break it down on the board — step by step, with full reasoning.
                  </p>
                </div>

                {/* ── Mode toggle ── */}
                <div className="flex items-center justify-center gap-2 mb-8">
                  <button
                    onClick={() => setMode('quick')}
                    className={`flex flex-col items-center gap-1 px-5 py-3 rounded-xl text-sm font-semibold transition-all min-h-[44px] ${
                      mode === 'quick'
                        ? 'bg-indigo-500/20 border border-indigo-500/40 text-indigo-300'
                        : 'border border-white/[0.06] text-zinc-500 hover:text-zinc-400 hover:border-white/10'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <Zap size={15} />
                      <span>Quick Solve</span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-white/5 text-zinc-500">2 cr</span>
                    </div>
                    <span className="text-[10px] text-zinc-500 font-normal">Get the answer fast</span>
                  </button>
                  <button
                    onClick={() => setMode('teaching')}
                    className={`flex flex-col items-center gap-1 px-5 py-3 rounded-xl text-sm font-semibold transition-all min-h-[44px] ${
                      mode === 'teaching'
                        ? 'bg-violet-500/20 border border-violet-500/40 text-violet-300'
                        : 'border border-white/[0.06] text-zinc-500 hover:text-zinc-400 hover:border-white/10'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <GraduationCap size={15} />
                      <span>Teaching Mode</span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-white/5 text-zinc-500">5 cr</span>
                    </div>
                    <span className="text-[10px] text-zinc-500 font-normal">Step-by-step lesson</span>
                  </button>
                </div>

                {/* Example pills */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 max-w-lg mx-auto">
                  {EXAMPLES.map((ex) => (
                    <button
                      key={ex.label}
                      onClick={() => { setProblem(ex.problem); solve(ex.problem) }}
                      className="text-left p-3 rounded-xl border border-white/[0.06] bg-white/[0.02] hover:bg-white/[0.05] hover:border-indigo-500/30 transition-all group"
                    >
                      <div className="flex items-center gap-2 mb-1.5">
                        <span className="text-sm">{ex.icon}</span>
                        <span className="text-xs font-semibold text-indigo-400">{ex.label}</span>
                      </div>
                      <div className="text-xs text-zinc-500 leading-relaxed line-clamp-2 group-hover:text-zinc-400 transition-colors">{ex.problem}</div>
                    </button>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Photo preview */}
          {photoPreview && !displayText && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mb-4 relative inline-block">
              <img src={photoPreview} alt="Problem" className="max-h-40 rounded-lg border border-white/10" />
              <button onClick={() => { setPhotoBase64(''); setPhotoPreview(''); setPhotoMime('') }}
                className="absolute -top-2 -right-2 w-11 h-11 bg-zinc-800 border border-zinc-600 rounded-full flex items-center justify-center">
                <X size={12} className="text-zinc-400" />
              </button>
            </motion.div>
          )}

          {/* Loading: quick mode */}
          {loading && !displayText && mode === 'quick' && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex items-center gap-3 py-12 justify-center"
            >
              <div className="flex gap-1">
                {[0, 1, 2].map(i => (
                  <motion.div
                    key={i}
                    className="w-2 h-2 rounded-full bg-indigo-400"
                    animate={{ y: [0, -8, 0], opacity: [0.4, 1, 0.4] }}
                    transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.15 }}
                  />
                ))}
              </div>
              <span className="text-sm text-zinc-400 font-medium">Solving on the board...</span>
            </motion.div>
          )}

          {/* Loading: teaching mode — preparing lesson */}
          {preparingLesson && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col items-center gap-4 py-16"
            >
              <div className="relative">
                <div className="w-16 h-16 rounded-2xl bg-violet-500/20 border border-violet-500/30 flex items-center justify-center">
                  <GraduationCap size={28} className="text-violet-400" />
                </div>
                <motion.div
                  className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-violet-500 flex items-center justify-center"
                  animate={{ scale: [1, 1.2, 1] }}
                  transition={{ duration: 1.5, repeat: Infinity }}
                >
                  <Loader2 size={12} className="text-white animate-spin" />
                </motion.div>
              </div>
              <div className="text-center">
                <p className="text-sm font-medium text-violet-300">Preparing your lesson...</p>
                <p className="text-xs text-zinc-500 mt-1">AI is solving and organizing the steps</p>
              </div>
            </motion.div>
          )}

          {/* ── THE BOARD: content ── */}
          {displayText && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="board-content prose-ai"
            >
              {/* Teaching mode step indicator */}
              {isTeachingActive && (
                <div className="flex items-center gap-3 mb-6">
                  <div className="flex items-center gap-1.5">
                    <GraduationCap size={14} className="text-violet-400" />
                    <span className="text-xs font-semibold text-violet-400">Teaching Mode</span>
                  </div>
                  <div className="flex-1 h-1.5 rounded-full bg-white/5 overflow-hidden">
                    <motion.div
                      className="h-full rounded-full bg-gradient-to-r from-violet-500 to-indigo-500"
                      initial={{ width: 0 }}
                      animate={{ width: `${((currentStep + 1) / steps.length) * 100}%` }}
                      transition={{ duration: 0.3 }}
                    />
                  </div>
                  <span className="text-xs text-zinc-500 tabular-nums">
                    {currentStep + 1}/{steps.length}
                  </span>
                </div>
              )}

              <ReactMarkdown
                remarkPlugins={[remarkMath, remarkGfm]}
                rehypePlugins={[rehypeKatex]}
                components={{
                  h2: ({ children }) => (
                    <h2 className="text-xl font-bold text-white mt-8 mb-4 first:mt-0 pb-2 border-b border-indigo-500/20">
                      {children}
                    </h2>
                  ),
                  h3: ({ children }) => (
                    <div className="flex items-center gap-3 mt-8 mb-3 first:mt-0">
                      <div className="w-7 h-7 rounded-lg bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center shrink-0">
                        <Lightbulb size={13} className="text-indigo-400" />
                      </div>
                      <h3 className="text-base font-bold text-indigo-300">{children}</h3>
                    </div>
                  ),
                  p: ({ children }) => (
                    <p className="mb-3 last:mb-0 leading-[2] text-zinc-200/90 text-[15px]">
                      {children}
                    </p>
                  ),
                  strong: ({ children }) => <strong className="font-bold text-white">{children}</strong>,
                  em: ({ children }) => <em className="text-indigo-300/90 not-italic font-medium">{children}</em>,
                  ul: ({ children }) => <ul className="list-disc list-outside ml-5 mb-3 space-y-1.5">{children}</ul>,
                  ol: ({ children }) => <ol className="list-decimal list-outside ml-5 mb-3 space-y-1.5">{children}</ol>,
                  li: ({ children }) => <li className="text-zinc-200/90 text-[15px] leading-[1.9]">{children}</li>,
                  hr: () => <hr className="border-white/[0.06] my-6" />,
                  blockquote: ({ children }) => (
                    <blockquote className="border-l-2 border-indigo-500/40 pl-4 my-4 text-zinc-300/80 italic">{children}</blockquote>
                  ),
                  code: ({ children, className }) => {
                    if (className?.includes('language-graph')) {
                      try {
                        const data = JSON.parse(String(children))
                        return <GraphCanvas data={data} />
                      } catch { return null }
                    }
                    const isBlock = className?.includes('language-')
                    return isBlock ? (
                      <code className="block bg-white/[0.03] border border-white/[0.06] rounded-lg px-4 py-3 text-xs font-mono text-zinc-300 my-3 overflow-x-auto whitespace-pre">{children}</code>
                    ) : (
                      <code className="bg-indigo-500/10 text-indigo-300 px-1.5 py-0.5 rounded text-[13px] font-mono">{children}</code>
                    )
                  },
                }}
              >
                {displayText}
              </ReactMarkdown>

              {/* Writing cursor (quick mode only) */}
              {loading && mode === 'quick' && (
                <span ref={cursorRef} className="inline-block">
                  <motion.span
                    className="inline-block w-0.5 h-5 bg-indigo-400 rounded-full ml-1 align-middle"
                    animate={{ opacity: [1, 0, 1] }}
                    transition={{ duration: 0.8, repeat: Infinity }}
                  />
                </span>
              )}

              {/* Teaching mode: "Next Step" prompt */}
              {isTeachingActive && currentStep < steps.length - 1 && !isPlaying && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-6"
                >
                  <button
                    onClick={() => goToStep(currentStep + 1)}
                    className="group flex items-center gap-2 px-5 py-3 rounded-xl bg-violet-500/10 border border-violet-500/30 hover:bg-violet-500/20 transition-all min-h-[44px]"
                  >
                    <span className="text-sm font-semibold text-violet-300">Next Step</span>
                    <motion.div
                      animate={{ x: [0, 4, 0] }}
                      transition={{ duration: 1.5, repeat: Infinity }}
                    >
                      <ChevronRight size={16} className="text-violet-400" />
                    </motion.div>
                  </button>
                </motion.div>
              )}

              {/* Teaching mode: lesson complete */}
              {isTeachingActive && currentStep >= steps.length - 1 && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                  className="mt-8 p-4 rounded-xl border border-emerald-500/20 bg-emerald-500/5 text-center"
                >
                  <p className="text-sm font-semibold text-emerald-300 mb-1">Lesson Complete!</p>
                  <p className="text-xs text-zinc-500">Use the controls below to replay any step</p>
                </motion.div>
              )}
            </motion.div>
          )}

          {/* Done actions (quick mode) */}
          {done && displayText && mode === 'quick' && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="flex items-center gap-3 mt-8 mb-4"
            >
              <button
                onClick={reset}
                className="flex items-center gap-2 bg-indigo-500 hover:bg-indigo-400 text-white px-5 py-2.5 rounded-xl font-semibold text-sm transition-colors min-h-[44px]"
              >
                <Eraser size={14} /> Clear Board
              </button>
              <button
                onClick={() => boardRef.current?.scrollTo({ top: 0, behavior: 'smooth' })}
                className="flex items-center gap-2 border border-white/10 hover:border-white/20 text-zinc-400 hover:text-zinc-300 px-4 py-2.5 rounded-xl text-sm transition-colors min-h-[44px]"
              >
                <RotateCcw size={14} /> Scroll Top
              </button>
            </motion.div>
          )}
        </div>
      </div>

      {/* ── Teaching mode playback controls ── */}
      <AnimatePresence>
        {isTeachingActive && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="shrink-0 border-t border-white/[0.06] bg-[#0d0d1a]/95 backdrop-blur-sm px-4 py-3"
          >
            <div className="max-w-3xl mx-auto flex items-center justify-between gap-3">
              {/* Left: voice toggle + clear */}
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    if (voiceEnabled && audioRef.current) audioRef.current.pause()
                    setVoiceEnabled(!voiceEnabled)
                  }}
                  className={`w-11 h-11 rounded-xl flex items-center justify-center transition-all ${
                    voiceEnabled
                      ? 'bg-violet-500/20 border border-violet-500/40 text-violet-300'
                      : 'border border-white/[0.06] text-zinc-500 hover:text-zinc-400'
                  }`}
                  title={voiceEnabled ? 'Mute voice' : 'Enable voice'}
                >
                  {voiceEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
                </button>
                <button
                  onClick={reset}
                  className="w-11 h-11 rounded-xl border border-white/[0.06] flex items-center justify-center text-zinc-500 hover:text-zinc-400 transition-colors"
                  title="Clear board"
                >
                  <Eraser size={15} />
                </button>
              </div>

              {/* Center: playback */}
              <div className="flex items-center gap-1">
                <button
                  onClick={() => goToStep(0)}
                  className="w-11 h-11 rounded-lg flex items-center justify-center text-zinc-500 hover:text-zinc-300 transition-colors"
                  title="Restart"
                >
                  <SkipBack size={15} />
                </button>
                <button
                  onClick={() => goToStep(currentStep - 1)}
                  disabled={currentStep <= 0}
                  className="w-11 h-11 rounded-lg flex items-center justify-center text-zinc-500 hover:text-zinc-300 disabled:opacity-30 transition-colors"
                  title="Previous step"
                >
                  <ChevronRight size={16} className="rotate-180" />
                </button>
                <button
                  onClick={() => setIsPlaying(!isPlaying)}
                  className="w-11 h-11 rounded-xl bg-violet-500/20 border border-violet-500/40 flex items-center justify-center text-violet-300 hover:bg-violet-500/30 transition-all"
                  title={isPlaying ? 'Pause' : 'Play'}
                >
                  {isPlaying ? <Pause size={18} /> : <Play size={18} className="ml-0.5" />}
                </button>
                <button
                  onClick={() => goToStep(currentStep + 1)}
                  disabled={currentStep >= steps.length - 1}
                  className="w-11 h-11 rounded-lg flex items-center justify-center text-zinc-500 hover:text-zinc-300 disabled:opacity-30 transition-colors"
                  title="Next step"
                >
                  <ChevronRight size={16} />
                </button>
                <button
                  onClick={() => goToStep(steps.length - 1)}
                  className="w-11 h-11 rounded-lg flex items-center justify-center text-zinc-500 hover:text-zinc-300 transition-colors"
                  title="Skip to end"
                >
                  <SkipForward size={15} />
                </button>
              </div>

              {/* Right: speed */}
              <button
                onClick={() => {
                  const idx = SPEEDS.indexOf(playbackSpeed as typeof SPEEDS[number])
                  setPlaybackSpeed(SPEEDS[(idx + 1) % SPEEDS.length])
                }}
                className="px-3 py-1.5 rounded-lg border border-white/[0.06] text-xs font-semibold text-zinc-400 hover:text-zinc-300 transition-colors min-w-[48px] text-center"
                title="Change speed"
              >
                {playbackSpeed}x
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Input bar ── */}
      <div className="shrink-0 border-t px-4 sm:px-6 py-3" style={{ borderColor: 'var(--border)', background: 'var(--bg)', paddingBottom: 'calc(12px + env(safe-area-inset-bottom, 0px))' }}>
        <form onSubmit={handleSubmit} className="max-w-3xl mx-auto">
          <input ref={photoRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={handlePhoto} />

          <div className="flex gap-2 items-center">
            {/* Camera button */}
            <button
              type="button"
              onClick={() => photoRef.current?.click()}
              className="w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 transition-all hover:border-indigo-500/40 hover:bg-indigo-500/5"
              style={{ borderColor: 'var(--border)', background: 'var(--bg-card)' }}
              title="Photo of problem"
            >
              {photoPreview ? (
                <ImageIcon size={16} className="text-indigo-400" />
              ) : (
                <Camera size={16} style={{ color: 'var(--fg-dim)' }} />
              )}
            </button>

            {/* Input */}
            <div className="flex-1 relative">
              <input
                value={problem}
                onChange={e => setProblem(e.target.value)}
                placeholder="Type any academic problem..."
                className="w-full rounded-xl border px-4 py-2.5 text-base lg:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50 placeholder:opacity-40 pr-12"
                style={{ borderColor: 'var(--border)', background: 'var(--bg-card)', color: 'var(--fg)' }}
                disabled={loading}
                onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSubmit(e) } }}
              />
            </div>

            {/* Send */}
            <button
              type="submit"
              disabled={loading || (!problem.trim() && !photoBase64)}
              className={`w-11 h-11 rounded-xl text-white flex items-center justify-center shrink-0 transition-all shadow-lg disabled:shadow-none disabled:opacity-30 ${
                mode === 'teaching'
                  ? 'bg-gradient-to-br from-violet-500 to-purple-600 hover:from-violet-400 hover:to-purple-500 shadow-violet-500/20'
                  : 'bg-gradient-to-br from-indigo-500 to-violet-600 hover:from-indigo-400 hover:to-violet-500 shadow-indigo-500/20'
              }`}
            >
              {loading ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
            </button>
          </div>
        </form>
      </div>

      {/* Board styles */}
      <style jsx global>{`
        .board-content .katex-display {
          margin: 1.2em 0;
          padding: 1em 1.2em;
          background: rgba(99, 102, 241, 0.04);
          border: 1px solid rgba(99, 102, 241, 0.12);
          border-radius: 12px;
          overflow-x: auto;
        }
        .board-content .katex-display > .katex {
          color: #c7d2fe;
        }
        .board-content .katex {
          color: #a5b4fc;
          font-size: 1.05em;
        }
        .board-content .katex .boxed {
          border-color: #818cf8 !important;
          padding: 4px 10px !important;
          border-radius: 6px;
          background: rgba(99, 102, 241, 0.08);
        }
        .board-content > * {
          animation: boardFadeIn 0.15s ease-out;
        }
        @keyframes boardFadeIn {
          from { opacity: 0.4; transform: translateY(2px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  )
}
