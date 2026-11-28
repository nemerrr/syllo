'use client'

import { useState } from 'react'
import { Card, CardHeader, CardContent, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Brain, Zap, CheckCircle2 } from 'lucide-react'

export default function WhatShouldIDoNow() {
  const [recommendation, setRecommendation] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [steps, setSteps] = useState<string[]>([])

  async function analyze() {
    setLoading(true)
    setRecommendation(null)
    setSteps([])

    const analysisSteps = ['Analyzing your courses...', 'Checking deadlines...', 'Calculating priorities...', 'Generating recommendation...']
    for (let i = 0; i < analysisSteps.length; i++) {
      await new Promise(r => setTimeout(r, 600))
      setSteps(prev => [...prev, analysisSteps[i]])
    }

    try {
      const res = await fetch('/api/ai/agent', { method: 'POST' })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        if (data.error === 'daily_limit') {
          setRecommendation(`You've reached your daily credit limit. ${data.plan === 'free' ? 'Upgrade for more.' : 'Resets at midnight.'}`)
        } else {
          setRecommendation('Unable to get recommendation. Please try again.')
        }
      } else {
        setRecommendation(data.reason || data.recommendation || 'No recommendation available.')
      }
    } catch {
      setRecommendation('Unable to get recommendation. Please check your connection.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 bg-indigo-500 rounded-lg flex items-center justify-center">
            <Brain size={14} className="text-white" />
          </div>
          <CardTitle>What should I do now?</CardTitle>
        </div>
      </CardHeader>
      <CardContent>
        {!recommendation && !loading && (
          <div className="text-center py-6">
            <p className="text-zinc-400 text-sm mb-4">
              Let AI analyze your deadlines and priorities.
            </p>
            <Button onClick={analyze} className="gap-2">
              <Zap size={14} />
              Analyze My Day
            </Button>
          </div>
        )}
        {loading && (
          <div className="py-4 space-y-2">
            {steps.map((step, i) => (
              <div key={i} className="flex items-center gap-2 text-sm">
                <CheckCircle2 size={14} className="text-indigo-400" />
                <span className="text-zinc-400">{step}</span>
              </div>
            ))}
          </div>
        )}
        {recommendation && (
          <div>
            <div className="bg-indigo-500/5 border border-indigo-500/20 rounded-xl p-4 text-sm text-zinc-300 whitespace-pre-wrap">
              {recommendation}
            </div>
            <Button variant="ghost" size="sm" onClick={analyze} className="mt-3">Refresh</Button>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
