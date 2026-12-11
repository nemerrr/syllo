'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { Mic, MicOff, Volume2, X, Loader2, AlertCircle, ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'

type VoiceState = 'idle' | 'recording' | 'transcribing' | 'thinking' | 'speaking' | 'error'
type Lang = 'en' | 'ar'

interface Msg { role: 'user' | 'assistant'; content: string }
interface Props {
  courses: Array<{ id: string; name: string; color: string }>
  onClose: () => void
}

function stripMd(t: string) {
  return t.replace(/#{1,6}\s+/g,'').replace(/\*\*(.+?)\*\*/g,'$1').replace(/\*(.+?)\*/g,'$1')
          .replace(/`(.+?)`/g,'$1').replace(/\[(.+?)\]\(.+?\)/g,'$1').replace(/\n+/g,' ').trim()
}


const GREET: Record<Lang,string> = {
  en: "Hi! I'm Syllo, your AI tutor. What would you like to learn?",
  ar: 'مرحباً! أنا سيللو، معلمك الذكي. ماذا تريد أن تتعلم اليوم؟',
}

const STATUS: Record<Lang, Partial<Record<VoiceState,string>>> = {
  en: { idle:'Tap to speak', recording:'Listening…', transcribing:'Processing…', thinking:'Thinking…', speaking:'Speaking…' },
  ar: { idle:'اضغط للتحدث', recording:'جار الاستماع…', transcribing:'جار المعالجة…', thinking:'جار التفكير…', speaking:'جار الكلام…' },
}

export default function VoiceTutor({ courses, onClose }: Props) {
  const [state, setState] = useState<VoiceState>('idle')
  const [history, setHistory] = useState<Msg[]>([])
  const [courseId, setCourseId] = useState('')
  const [errMsg, setErrMsg] = useState('')
  const [autoListen, setAutoListen] = useState(false)
  const [lang, setLang] = useState<Lang>('en')
  const [micBlocked, setMicBlocked] = useState(false)
  const [showCourses, setShowCourses] = useState(false)

  const histRef = useRef<Msg[]>([])
  const autoRef = useRef(false)
  const langRef = useRef<Lang>('en')
  const recRef = useRef<MediaRecorder|null>(null)
  const streamRef = useRef<MediaStream|null>(null)
  const audioRef = useRef<HTMLAudioElement|null>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const mountedRef = useRef(true)

  useEffect(() => { histRef.current = history }, [history])
  useEffect(() => { autoRef.current = autoListen }, [autoListen])
  useEffect(() => { langRef.current = lang }, [lang])
  useEffect(() => { scrollRef.current?.scrollTo({ top: 9999, behavior:'smooth' }) }, [history])

  // Mount greeting — do NOT auto-speak: iOS Safari blocks audio.play() without a direct user gesture
  useEffect(() => {
    mountedRef.current = true
    const g = GREET[lang]
    setHistory([{ role:'assistant', content:g }])
    return () => {
      mountedRef.current = false
      stopRec(false)
      audioRef.current?.pause()
      if (typeof window !== 'undefined') window.speechSynthesis?.cancel()
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function stopRec(doTranscribe = true) {
    if (recRef.current && recRef.current.state !== 'inactive') {
      if (!doTranscribe) {
        recRef.current.ondataavailable = null
        recRef.current.onstop = null
      }
      try { recRef.current.stop() } catch { /**/ }
    }
    // When transcribing, let onstop handler clean up stream — stopping tracks early loses audio on mobile Safari
    if (!doTranscribe) {
      streamRef.current?.getTracks().forEach(t => t.stop())
      streamRef.current = null
      recRef.current = null
    }
  }

  async function startRec() {
    if (!mountedRef.current) return
    setErrMsg(''); setMicBlocked(false)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      if (!mountedRef.current) { stream.getTracks().forEach(t => t.stop()); return }
      streamRef.current = stream

      // iOS Safari only supports audio/mp4 — must probe in order
      const mime = [
        'audio/mp4',               // iOS Safari (must be first)
        'audio/webm;codecs=opus',  // Chrome / Edge
        'audio/webm',              // Chrome / Edge fallback
        'audio/ogg;codecs=opus',   // Firefox
      ].find(m => MediaRecorder.isTypeSupported(m)) || ''

      const rec = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream)
      recRef.current = rec
      const chunks: Blob[] = []
      rec.ondataavailable = e => { if (e.data.size > 0) chunks.push(e.data) }
      rec.onerror = () => {
        stream.getTracks().forEach(t => t.stop())
        streamRef.current = null; recRef.current = null
        if (mountedRef.current) {
          setErrMsg(lang === 'ar' ? 'خطأ في التسجيل' : 'Recording error — try again')
          setState('error')
        }
      }
      rec.onstop = () => {
        stream.getTracks().forEach(t => t.stop())
        streamRef.current = null; recRef.current = null
        if (!mountedRef.current) return
        // Detect actual type: prefer rec.mimeType, fall back based on mime probe
        const actualType = rec.mimeType || mime || 'audio/mp4'
        const blob = new Blob(chunks, { type: actualType })
        // Guard: empty blob only — short voice clips can be < 1 KB
        if (blob.size === 0) { setState('idle'); return }
        transcribe(blob)
      }
      rec.start()
      if (mountedRef.current) setState('recording')
    } catch (e) {
      if (!mountedRef.current) return
      streamRef.current?.getTracks().forEach(t => t.stop())
      streamRef.current = null
      const denied = e instanceof Error && (e.name === 'NotAllowedError' || e.name === 'PermissionDeniedError')
      setMicBlocked(denied)
      setErrMsg(denied
        ? (lang === 'ar' ? 'الميكروفون محجوب — أذهب للإعدادات واسمح بالميكروفون' : 'Mic blocked — allow microphone in Settings')
        : (lang === 'ar' ? 'خطأ في الميكروفون' : 'Mic error — try again'))
      setState('error')
    }
  }

  // TTS with browser fallback
  const speak = useCallback(async (text: string, l: Lang) => {
    if (!mountedRef.current) return
    setState('speaking')
    const clean = stripMd(text)

    try {
      const res = await fetch('/api/ai/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: clean, lang: l }),
      })
      if (!res.ok) throw new Error('tts_api_fail')
      const blob = await res.blob()
      if (!mountedRef.current) return
      const url = URL.createObjectURL(blob)
      const audio = new Audio(url)
      audioRef.current = audio
      audio.onended = () => {
        URL.revokeObjectURL(url)
        if (!mountedRef.current) return
        setState('idle')
        if (autoRef.current) startRec()
      }
      audio.onerror = () => {
        URL.revokeObjectURL(url)
        if (mountedRef.current) setState('idle')
      }
      await audio.play()
    } catch {
      // Browser TTS fallback
      if (typeof window === 'undefined' || !window.speechSynthesis) { if (mountedRef.current) setState('idle'); return }
      try {
        window.speechSynthesis.cancel()
        const u = new SpeechSynthesisUtterance(clean)
        u.lang = l === 'ar' ? 'ar-SA' : 'en-US'; u.rate = 0.92
        u.onend = () => { if (mountedRef.current) { setState('idle'); if (autoRef.current) startRec() } }
        u.onerror = () => { if (mountedRef.current) setState('idle') }
        window.speechSynthesis.speak(u)
      } catch { if (mountedRef.current) setState('idle') }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function transcribe(blob: Blob) {
    if (!mountedRef.current) return
    setState('transcribing')
    try {
      // Derive correct file extension from actual blob type so Whisper can parse it
      const ext = blob.type.includes('mp4') || blob.type.includes('m4a') ? 'm4a'
                : blob.type.includes('ogg') ? 'ogg'
                : 'webm'
      const form = new FormData()
      form.append('audio', blob, `rec.${ext}`)
      const res = await fetch('/api/ai/transcribe', { method: 'POST', body: form })
      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        throw new Error(body.error || 'Transcription failed')
      }
      const { text } = await res.json() as { text?:string }
      if (!text?.trim()) { if (mountedRef.current) setState('idle'); return }

      const userMsg: Msg = { role:'user', content:text }
      if (mountedRef.current) setHistory(p => [...p, userMsg])

      const currentLang = langRef.current
      if (mountedRef.current) setState('thinking')

      const chatRes = await fetch('/api/ai/chat', {
        method:'POST',
        headers:{ 'Content-Type':'application/json' },
        body: JSON.stringify({
          messages: [...histRef.current, userMsg],
          courseId: courseId || null,
          lang: currentLang,
        }),
      })
      if (!chatRes.ok) {
        const errBody = await chatRes.json().catch(() => ({}))
        throw new Error(errBody.error === 'daily_limit' ? 'Daily credit limit reached' : 'AI error')
      }

      const reader = chatRes.body?.getReader()
      const dec = new TextDecoder()
      let full = ''; let buf = ''
      if (reader) {
        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          buf += dec.decode(value, { stream:true })
          const lines = buf.split('\n'); buf = lines.pop() || ''
          for (const line of lines) {
            if (line.startsWith('data: ')) {
              try { const d = JSON.parse(line.slice(6)); if (d.type==='text') full += d.content } catch { /**/ }
            }
          }
        }
      }

      if (!mountedRef.current) return
      if (full.trim()) {
        setHistory(p => [...p, { role:'assistant', content:full }])
        speak(full, currentLang)
      } else {
        setState('idle')
      }
    } catch (e) {
      if (!mountedRef.current) return
      setErrMsg(e instanceof Error ? e.message : 'Something went wrong')
      setState('error')
    }
  }

  function handleMic() {
    if (state === 'recording') { stopRec(true); setState('transcribing') }
    else if (state === 'speaking') { audioRef.current?.pause(); window.speechSynthesis?.cancel(); startRec() }
    else { startRec() }
  }

  function switchLang(l: Lang) {
    setLang(l); langRef.current = l
    audioRef.current?.pause()
    if (typeof window !== 'undefined') window.speechSynthesis?.cancel()
    setState('idle'); setErrMsg('')
    const g = GREET[l]
    setHistory([{ role:'assistant', content:g }])
    setTimeout(() => { if (mountedRef.current) speak(g, l) }, 100)
  }

  function close() {
    stopRec(false)
    audioRef.current?.pause()
    if (typeof window !== 'undefined') window.speechSynthesis?.cancel()
    onClose()
  }

  const busy = state === 'transcribing' || state === 'thinking'
  const last = history[history.length - 1]
  const selCourse = courses.find(c => c.id === courseId)
  const isRtl = lang === 'ar'

  const ORB: Record<VoiceState,{ from:string; to:string; glow:string; ripple:boolean }> = {
    idle:        { from:'#6366f1', to:'#7c3aed', glow:'rgba(99,102,241,0.3)',  ripple:false },
    recording:   { from:'#ef4444', to:'#e11d48', glow:'rgba(239,68,68,0.4)',   ripple:true  },
    transcribing:{ from:'#6366f1', to:'#7c3aed', glow:'rgba(99,102,241,0.25)', ripple:false },
    thinking:    { from:'#6366f1', to:'#7c3aed', glow:'rgba(99,102,241,0.25)', ripple:false },
    speaking:    { from:'#10b981', to:'#0d9488', glow:'rgba(16,185,129,0.38)', ripple:false },
    error:       { from:'#ef4444', to:'#b91c1c', glow:'rgba(239,68,68,0.25)',  ripple:false },
  }
  const orb = ORB[state]

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col overflow-hidden"
      style={{ background:'var(--bg)', direction: isRtl ? 'rtl' : 'ltr' }}
      onKeyDown={e => { if (e.key === 'Escape') onClose() }}
      tabIndex={-1}
      ref={(el: HTMLDivElement | null) => el?.focus()}
    >
      {/* Ambient glow */}
      <div className="absolute inset-0 pointer-events-none transition-all duration-700"
        style={{ background:`radial-gradient(circle at 50% 40%, ${orb.glow} 0%, transparent 60%)` }} />

      {/* Header */}
      <div className="relative z-10 flex items-center justify-between px-4 shrink-0"
        style={{ paddingTop:'max(16px,env(safe-area-inset-top,16px))', paddingBottom:'12px' }}>

        <button onClick={close} aria-label="Close voice tutor"
          className="w-10 h-10 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-zinc-400 active:scale-90 transition-transform">
          <X size={18} />
        </button>

        {/* EN / AR toggle */}
        <div className="flex bg-white/5 border border-white/10 rounded-2xl p-1 gap-0.5">
          {(['en','ar'] as Lang[]).map(l => (
            <button key={l} onClick={() => switchLang(l)}
              className={cn('px-4 py-1.5 rounded-xl text-xs font-bold transition-all',
                lang===l ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-500/30' : 'text-zinc-500 hover:text-zinc-300'
              )}>
              {l==='en' ? 'EN' : 'عربي'}
            </button>
          ))}
        </div>

        {/* Course dropdown trigger */}
        <div className="relative">
          <button onClick={() => setShowCourses(p => !p)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-2xl bg-white/5 border border-white/10 text-xs text-zinc-400 active:scale-95 transition-transform max-w-[110px]">
            {selCourse
              ? <><div className="w-2 h-2 rounded-full shrink-0" style={{ background:selCourse.color }}/><span className="truncate">{selCourse.name}</span></>
              : <span>{isRtl ? 'المادة' : 'Course'}</span>
            }
            <ChevronDown size={12} className={cn('shrink-0 transition-transform',showCourses&&'rotate-180')} />
          </button>
          {showCourses && (
            <div className="absolute top-11 right-0 z-20 bg-zinc-900 border border-zinc-700 rounded-2xl overflow-hidden shadow-2xl min-w-[160px]">
              <button onClick={() => { setCourseId(''); setShowCourses(false) }}
                className="w-full text-left px-4 py-3 text-xs text-zinc-400 hover:bg-zinc-800 border-b border-zinc-800">
                {isRtl ? 'كل المواد' : 'All courses'}
              </button>
              {courses.map(c => (
                <button key={c.id} onClick={() => { setCourseId(c.id); setShowCourses(false) }}
                  className="w-full text-left px-4 py-3 text-xs text-zinc-300 hover:bg-zinc-800 flex items-center gap-2 border-b border-zinc-800 last:border-0">
                  <div className="w-2 h-2 rounded-full shrink-0" style={{ background:c.color }}/>
                  <span className="truncate">{c.name}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Main area */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center gap-6 px-6 overflow-hidden">

        {/* Orb */}
        <div className="relative flex items-center justify-center">
          {orb.ripple && (
            <>
              <div className="absolute w-64 h-64 rounded-full animate-ping" style={{ background:'rgba(239,68,68,0.07)', animationDuration:'1.4s' }}/>
              <div className="absolute w-52 h-52 rounded-full animate-ping" style={{ background:'rgba(239,68,68,0.11)', animationDuration:'1s', animationDelay:'0.2s' }}/>
            </>
          )}
          <div className="absolute w-52 h-52 rounded-full" style={{ background:`radial-gradient(circle, ${orb.glow} 0%, transparent 70%)`, transition:'background 0.6s ease' }}/>
          <div
            className={cn('w-40 h-40 rounded-full flex items-center justify-center', busy && 'animate-pulse')}
            style={{
              background:`radial-gradient(circle at 38% 32%, ${orb.from}, ${orb.to})`,
              boxShadow:`0 0 60px ${orb.glow}, 0 20px 40px rgba(0,0,0,0.5)`,
              transition:'background 0.5s ease, box-shadow 0.5s ease',
              animationDuration:'1.8s',
            }}
          >
            {state==='recording'   ? <Mic size={52} className="text-white" /> :
             state==='speaking'    ? <Volume2 size={52} className="text-white" /> :
             state==='transcribing'||state==='thinking' ? <Loader2 size={48} className="text-white animate-spin" /> :
             state==='error'       ? <AlertCircle size={48} className="text-white" /> :
             <div className="flex items-center gap-1.5">
               {[16,26,34,26,16].map((h,i) => <div key={i} className="rounded-full bg-white/70" style={{ width:5, height:h }}/>)}
             </div>
            }
          </div>
        </div>

        {/* Speaking bars */}
        {state==='speaking' && (
          <div className="flex items-end gap-1.5 h-8 -mt-2">
            {[10,18,28,22,32,18,10].map((h,i) => (
              <div key={i} className="rounded-full animate-bounce"
                style={{ width:5, height:h, background:'linear-gradient(to top,#10b981,#34d399)', animationDelay:`${i*0.07}s`, animationDuration:'0.55s' }}/>
            ))}
          </div>
        )}

        {/* Status */}
        <div className="text-center">
          <p className={cn('font-semibold text-base tracking-wide',
            state==='error' ? 'text-red-400 text-sm' :
            state==='recording' ? 'text-red-300' :
            state==='speaking' ? 'text-emerald-300' : 'text-zinc-300'
          )}>
            {state==='error' ? errMsg : (STATUS[lang][state] || '')}
          </p>
          {state==='error' && micBlocked && (
            <p className="text-[11px] text-zinc-600 mt-2 max-w-[240px] mx-auto leading-relaxed">
              {isRtl
                ? 'اذهب إلى إعدادات المتصفح ← الميكروفون ← سماح'
                : 'Browser Settings → Microphone → Allow for this site'}
            </p>
          )}
        </div>

        {/* Latest message */}
        {last && (
          <div ref={scrollRef}
            className={cn('w-full max-w-sm px-5 py-3.5 rounded-3xl border text-sm leading-relaxed',
              last.role==='user'
                ? 'bg-indigo-500/15 border-indigo-500/25 text-indigo-200'
                : 'bg-white/5 border-white/8 text-zinc-200'
            )}>
            {last.content.length > 180 ? last.content.slice(0,180)+'…' : last.content}
          </div>
        )}
      </div>

      {/* Bottom controls */}
      <div className="relative z-10 flex flex-col items-center gap-4 px-6 shrink-0"
        style={{ paddingBottom:'max(36px,env(safe-area-inset-bottom,36px))' }}>

        <button
          onClick={handleMic}
          disabled={busy}
          aria-label={state === 'recording' ? 'Stop recording' : 'Start recording'}
          className={cn(
            'w-20 h-20 rounded-full flex items-center justify-center border-2 transition-all active:scale-90 shadow-xl',
            state==='recording'
              ? 'bg-red-500/20 border-red-400 text-red-300'
              : busy
              ? 'bg-white/3 border-white/8 text-zinc-600 cursor-not-allowed opacity-40'
              : micBlocked
              ? 'bg-zinc-800/60 border-zinc-600 text-zinc-500'
              : 'bg-white/6 border-white/15 text-white hover:bg-white/10'
          )}
          style={state==='recording' ? { boxShadow:'0 0 32px rgba(239,68,68,0.3)' } : {}}
        >
          {micBlocked ? <MicOff size={30}/> : <Mic size={30}/>}
        </button>

        <button
          onClick={() => setAutoListen(p => !p)}
          className={cn('flex items-center gap-2 px-5 py-2 rounded-full text-xs font-semibold border transition-all active:scale-95',
            autoListen ? 'bg-indigo-500/20 border-indigo-500/30 text-indigo-300' : 'bg-white/4 border-white/8 text-zinc-500'
          )}>
          <div className={cn('w-2 h-2 rounded-full', autoListen ? 'bg-indigo-400' : 'bg-zinc-600')}/>
          {isRtl
            ? (autoListen ? 'استماع تلقائي' : 'الاستماع التلقائي معطل')
            : (autoListen ? 'Auto-listen on' : 'Auto-listen off')
          }
        </button>
      </div>
    </div>
  )
}
