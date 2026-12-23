"use client"

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { gsap } from 'gsap'

/** Deterministic pseudo-random, so flake layout is stable between renders. */
const rand = (i: number, salt: number) => {
  const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453
  return x - Math.floor(x)
}
const FLAKES = Array.from({ length: 22 }, (_, i) => ({
  left: rand(i, 1) * 100,
  size: 2 + rand(i, 2) * 4,
  delay: -rand(i, 3) * 3,
  duration: 2.6 + rand(i, 4) * 2.2,
  drift: (rand(i, 5) - 0.5) * 60,
  opacity: 0.35 + rand(i, 6) * 0.5,
}))

/**
 * Winter Mode splash, ~1.6 s: dark overlay, golden snowflake, drifting snow,
 * logo reveal, warm amber wipe. Navigation starts at 0.95 s under the wipe; the
 * overlay fades only once the winter page is actually on screen, then unmounts.
 */
export function WinterSplash({
  arrived,
  onNavigate,
  onDone,
}: {
  arrived: boolean
  onNavigate: () => void
  onDone: () => void
}) {
  const root = useRef<HTMLDivElement>(null)
  const [waiting, setWaiting] = useState(false)
  const done = useRef(false)

  useEffect(() => {
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: 'power2.out' } })
      tl.fromTo(root.current, { opacity: 0 }, { opacity: 1, duration: 0.18 })
        .fromTo(
          '.wsp-glow',
          { scale: 0.3, opacity: 0 },
          { scale: 1, opacity: 1, duration: 0.6 },
          0.05
        )
        .fromTo(
          '.wsp-flake',
          { scale: 0.2, rotate: -140, opacity: 0 },
          { scale: 1, rotate: 0, opacity: 1, duration: 0.55, ease: 'back.out(1.7)' },
          0.08
        )
        .to('.wsp-flake', { y: -18, scale: 0.62, duration: 0.36, ease: 'power3.inOut' }, 0.42)
        .fromTo(
          '.wsp-logo',
          { y: 18, scale: 0.86, opacity: 0 },
          { y: 0, scale: 1, opacity: 1, duration: 0.4 },
          0.45
        )
        .fromTo('.wsp-title', { y: 10, opacity: 0 }, { y: 0, opacity: 1, duration: 0.3 }, 0.6)
        .fromTo(
          '.wsp-wipe',
          { yPercent: 40 },
          { yPercent: -40, duration: 0.45, ease: 'power2.inOut' },
          0.78
        )
        .call(
          () => {
            onNavigate()
            setWaiting(true)
          },
          [],
          0.95
        )
    }, root)
    return () => ctx.revert()
    // runs once per splash
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!waiting) return
    const finish = () => {
      if (done.current) return
      done.current = true
      gsap.to(root.current, { opacity: 0, duration: 0.3, ease: 'power1.out', onComplete: onDone })
    }
    if (arrived) {
      // one frame so the new page has painted under the overlay
      const raf = requestAnimationFrame(finish)
      return () => cancelAnimationFrame(raf)
    }
    // Slow network: never leave the overlay up indefinitely.
    const t = window.setTimeout(finish, 4000)
    return () => window.clearTimeout(t)
  }, [waiting, arrived, onDone])

  return (
    <div ref={root} className="wsp-root" style={{ opacity: 0 }} role="status" aria-live="polite">
      <span className="sr-only">Switching to Winter Mode</span>
      <div className="wsp-snow" aria-hidden>
        {FLAKES.map((f, i) => (
          <span
            key={i}
            style={{
              left: f.left + '%',
              width: f.size,
              height: f.size,
              opacity: f.opacity,
              animationDelay: f.delay + 's',
              animationDuration: f.duration + 's',
              ['--drift' as string]: f.drift + 'px',
            }}
          />
        ))}
      </div>
      <div className="wsp-center" aria-hidden>
        <div className="wsp-glow" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="wsp-flake" src="/assets/winter/effects/snowflake.svg" alt="" width={84} height={84} />
        <div className="wsp-logo">
          <Image src="/images/kabablogo.png" alt="" width={112} height={112} priority />
        </div>
        <p className="wsp-title">
          Switching to <em>Winter Mode</em>
        </p>
      </div>
      <div className="wsp-wipe" aria-hidden />
    </div>
  )
}
