'use client'

import { useState, useEffect } from 'react'
import { Download, X } from 'lucide-react'

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

export default function PWAInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [dismissed, setDismissed] = useState(false)

  useEffect(() => {
    // Don't show if already installed as PWA
    if (window.matchMedia('(display-mode: standalone)').matches) return

    // Don't show if user previously dismissed
    if (localStorage.getItem('pwa-prompt-dismissed')) return

    function handler(e: Event) {
      e.preventDefault()
      setDeferredPrompt(e as BeforeInstallPromptEvent)
    }

    window.addEventListener('beforeinstallprompt', handler)
    return () => window.removeEventListener('beforeinstallprompt', handler)
  }, [])

  if (!deferredPrompt || dismissed) return null

  async function handleInstall() {
    if (!deferredPrompt) return
    await deferredPrompt.prompt()
    const { outcome } = await deferredPrompt.userChoice
    if (outcome === 'accepted') {
      setDeferredPrompt(null)
    }
    setDismissed(true)
  }

  function handleDismiss() {
    setDismissed(true)
    localStorage.setItem('pwa-prompt-dismissed', '1')
  }

  return (
    <div
      className="fixed bottom-[calc(5rem+env(safe-area-inset-bottom,0px))] left-3 right-3 z-50 lg:hidden rounded-2xl border p-4 flex items-center gap-3 shadow-xl animate-in slide-in-from-bottom-4 duration-300"
      style={{ background: 'var(--bg-card)', borderColor: 'var(--accent-border)' }}
    >
      <div
        className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
        style={{ background: 'var(--accent-bg)' }}
      >
        <Download size={18} style={{ color: 'var(--accent-text)' }} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold" style={{ color: 'var(--fg)' }}>Install Syllo</p>
        <p className="text-xs" style={{ color: 'var(--fg-dim)' }}>Add to home screen for quick access</p>
      </div>
      <button
        onClick={handleInstall}
        className="shrink-0 px-4 py-2.5 rounded-xl text-xs font-bold text-white transition-all active:scale-95"
        style={{ background: 'var(--accent)' }}
      >
        Install
      </button>
      <button
        onClick={handleDismiss}
        aria-label="Dismiss install prompt"
        className="shrink-0 w-8 h-8 flex items-center justify-center rounded-lg transition-colors"
        style={{ color: 'var(--fg-faint)' }}
      >
        <X size={16} />
      </button>
    </div>
  )
}
