'use client'

import { useEffect, useState, type RefObject } from 'react'
import { ArrowDown, RefreshCw } from 'lucide-react'

const THRESHOLD = 80 // px the finger must travel before release triggers a reload
const HEIGHT = 48 // px height of the indicator

type State = 'idle' | 'pulling' | 'armed' | 'refreshing'

/**
 * Pull-to-refresh for the iOS home-screen app (which has no native one).
 * Listens on the scroll container and reloads the page when the user pulls
 * down far enough while it is scrolled to the top.
 */
export default function PullToRefresh({ scrollRef }: { scrollRef: RefObject<HTMLElement | null> }) {
  const [state, setState] = useState<State>('idle')
  const [dy, setDy] = useState(0)

  useEffect(() => {
    const el = scrollRef.current
    if (!el) return

    let startY = 0
    let tracking = false
    let pull = 0
    let refreshing = false

    const onStart = (e: TouchEvent) => {
      if (refreshing) return
      const target = e.target as HTMLElement | null
      // Only from the very top, and never from inside a modal overlay
      tracking = el.scrollTop <= 0 && !target?.closest('.fixed')
      startY = e.touches[0].clientY
      pull = 0
    }

    const onMove = (e: TouchEvent) => {
      if (!tracking) return
      const d = e.touches[0].clientY - startY
      if (d <= 0 || el.scrollTop > 0) {
        if (pull > 0) {
          pull = 0
          setDy(0)
          setState('idle')
        }
        return
      }
      pull = d
      setDy(d)
      setState(d >= THRESHOLD ? 'armed' : 'pulling')
    }

    const onEnd = () => {
      if (!tracking) return
      tracking = false
      if (pull >= THRESHOLD) {
        refreshing = true
        setState('refreshing')
        setTimeout(() => window.location.reload(), 400)
      } else {
        setState('idle')
        setDy(0)
      }
      pull = 0
    }

    el.addEventListener('touchstart', onStart, { passive: true })
    el.addEventListener('touchmove', onMove, { passive: true })
    el.addEventListener('touchend', onEnd, { passive: true })
    el.addEventListener('touchcancel', onEnd, { passive: true })
    return () => {
      el.removeEventListener('touchstart', onStart)
      el.removeEventListener('touchmove', onMove)
      el.removeEventListener('touchend', onEnd)
      el.removeEventListener('touchcancel', onEnd)
    }
  }, [scrollRef])

  const visible = state !== 'idle'
  const offset = state === 'refreshing' ? 0 : Math.min(dy * (HEIGHT / THRESHOLD), HEIGHT) - HEIGHT
  const opacity = state === 'refreshing' ? 1 : Math.min(dy / THRESHOLD, 1)

  return (
    <div
      aria-hidden="true"
      className="md:hidden fixed left-0 right-0 z-40 flex items-center justify-center gap-2 bg-orange-50 text-orange-600 text-sm font-semibold border-b border-orange-100 pointer-events-none"
      style={{
        top: 'env(safe-area-inset-top, 0px)',
        height: HEIGHT,
        transform: `translateY(${visible ? offset : -HEIGHT}px)`,
        opacity: visible ? opacity : 0,
        transition: state === 'pulling' || state === 'armed' ? 'none' : 'transform 0.2s, opacity 0.2s',
      }}
    >
      {state === 'refreshing' ? (
        <RefreshCw size={16} className="animate-spin" />
      ) : (
        <ArrowDown size={16} className={`transition-transform ${state === 'armed' ? 'rotate-180' : ''}`} />
      )}
      <span>
        {state === 'refreshing' ? 'Opdaterer…' : state === 'armed' ? 'Slip for at opdatere' : 'Træk for at opdatere'}
      </span>
    </div>
  )
}
