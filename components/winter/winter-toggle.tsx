"use client"

import { useEffect, useRef } from 'react'
import { cn } from '@/lib/utils'
import { useWinterMode } from './winter-mode'

/** Curved Winter Mode ON/OFF switch for the site header (desktop and mobile). */
export function WinterToggle({ className }: { className?: string }) {
  const { on, busy, toggle, takeFocus, warmUp } = useWinterMode()
  const ref = useRef<HTMLButtonElement>(null)

  // After switching modes the page changes; put focus back on the switch.
  useEffect(() => {
    if (takeFocus()) ref.current?.focus({ preventScroll: true })
  }, [takeFocus])

  // Fetch the splash + winter page in idle time so the switch responds instantly.
  useEffect(() => {
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number
      cancelIdleCallback?: (id: number) => void
    }
    if (w.requestIdleCallback) {
      const id = w.requestIdleCallback(warmUp, { timeout: 4000 })
      return () => w.cancelIdleCallback?.(id)
    }
    const t = window.setTimeout(warmUp, 2500)
    return () => window.clearTimeout(t)
  }, [warmUp])

  return (
    <button
      ref={ref}
      type="button"
      role="switch"
      aria-checked={on}
      aria-label="Winter Mode"
      aria-disabled={busy || undefined}
      onClick={toggle}
      onPointerEnter={warmUp}
      onFocus={warmUp}
      className={cn('kk-wtoggle', on && 'is-on', className)}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        className="kk-wtoggle-flake"
        src="/assets/winter/effects/snowflake.svg"
        alt=""
        width={16}
        height={16}
        aria-hidden
      />
      <span className="kk-wtoggle-label" aria-hidden>
        Winter<span className="kk-wtoggle-label-long"> Mode</span>
      </span>
      <span className="kk-wtoggle-track" aria-hidden>
        <span className="kk-wtoggle-state">{on ? 'ON' : 'OFF'}</span>
        <span className="kk-wtoggle-knob">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/assets/winter/effects/snowflake.svg" alt="" width={12} height={12} />
        </span>
      </span>
    </button>
  )
}
