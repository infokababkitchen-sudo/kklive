"use client"

import { useEffect, useRef } from 'react'

/**
 * Sparse snowfall drawn on one fixed canvas behind the menu cards.
 * pointer-events: none. Pauses when the tab is hidden or the canvas is
 * offscreen, and is not drawn at all with prefers-reduced-motion.
 */
export function Snowfall({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (motion.matches) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    type Flake = { x: number; y: number; r: number; vy: number; vx: number; a: number; p: number }
    let flakes: Flake[] = []
    let w = 0
    let h = 0
    let raf = 0
    let running = false
    let visible = true
    let last = 0

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      w = canvas.clientWidth
      h = canvas.clientHeight
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      // Sparse on purpose: ~22 flakes on a phone, capped at 70 on desktop.
      const count = Math.min(70, Math.max(18, Math.round(w / 18)))
      flakes = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 0.8 + Math.random() * 2.2,
        vy: 12 + Math.random() * 26,
        vx: -6 + Math.random() * 12,
        a: 0.25 + Math.random() * 0.5,
        p: Math.random() * Math.PI * 2,
      }))
    }

    const frame = (t: number) => {
      const dt = Math.min(0.05, (t - last) / 1000 || 0)
      last = t
      ctx.clearRect(0, 0, w, h)
      ctx.fillStyle = '#ffffff'
      for (const f of flakes) {
        f.p += dt
        f.y += f.vy * dt
        f.x += (f.vx + Math.sin(f.p) * 8) * dt
        if (f.y > h + 4) {
          f.y = -4
          f.x = Math.random() * w
        }
        if (f.x < -4) f.x = w + 4
        if (f.x > w + 4) f.x = -4
        ctx.globalAlpha = f.a
        ctx.beginPath()
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = 1
      raf = requestAnimationFrame(frame)
    }

    const sync = () => {
      const should = visible && document.visibilityState === 'visible'
      if (should && !running) {
        running = true
        last = performance.now()
        raf = requestAnimationFrame(frame)
      } else if (!should && running) {
        running = false
        cancelAnimationFrame(raf)
      }
    }

    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(canvas)
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting
      sync()
    })
    io.observe(canvas)
    document.addEventListener('visibilitychange', sync)
    sync()

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      document.removeEventListener('visibilitychange', sync)
    }
  }, [])

  return <canvas ref={ref} className={className} aria-hidden />
}
