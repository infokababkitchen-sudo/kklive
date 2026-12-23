"use client"

import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { Playfair_Display, Cinzel } from 'next/font/google'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { Leaf, MessageCircle, Plus, ShoppingBag, ChevronRight } from 'lucide-react'
import { Header } from '@/components/header'
import { BottomNav } from '@/components/bottom-nav'
import { DishSheet, getChoices, type AddOnGroup, type Choice } from '@/components/dish-card'
import { useCart, makeLineId } from '@/context/cart-context'
import { useMenu } from '@/hooks/use-menu'
import { winterDishes, type WinterDish } from '@/lib/winter-menu'
import { cn } from '@/lib/utils'
import type { Dish } from '@/types/menu'
import { Snowfall } from './snowfall'
import './winter-menu.css'

const display = Playfair_Display({
  subsets: ['latin'],
  weight: ['600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-wm-display',
  display: 'swap',
})
const caps = Cinzel({
  subsets: ['latin'],
  weight: ['600'],
  variable: '--font-wm-caps',
  display: 'swap',
})

const FLAKE = '/assets/winter/effects/snowflake.svg'
const EMBERS = 16

type Size = 'lg' | 'md' | 'sm'
interface Resolved {
  winter: WinterDish
  /** live catalog product, or undefined when unmatched / hidden by admin */
  dish?: Dish
}

export function WinterMenuView() {
  const menu = useMenu()
  const rootRef = useRef<HTMLDivElement>(null)
  const [sheet, setSheet] = useState<{ dish: Dish; choices: Choice[]; groups: AddOnGroup[] }>()

  const resolved = useMemo<Resolved[]>(() => {
    const byId = new Map(menu.dishes.map(d => [d.id, d]))
    return winterDishes.map(w => ({
      winter: w,
      dish: w.productId != null ? byId.get(w.productId) : undefined,
    }))
  }, [menu])

  const groupsFor = (dish: Dish) =>
    (menu.addOnGroups || []).filter(
      g => g.appliesTo.includes('all') || g.appliesTo.includes(dish.category)
    ) as AddOnGroup[]

  const whatsapp = menu.restaurantInfo?.whatsapp

  const signature = resolved.filter(r => r.winter.section === 'signature')
  const comfort = resolved.filter(r => r.winter.section === 'comfort')
  const favourite = resolved.filter(r => r.winter.section === 'favourite')

  // ------------------------------------------------------------ steam: run only on screen
  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const els = root.querySelectorAll<HTMLElement>('[data-steam]')
    const io = new IntersectionObserver(
      entries => {
        for (const e of entries) {
          if (e.isIntersecting) e.target.setAttribute('data-active', '')
          else e.target.removeAttribute('data-active')
        }
      },
      { rootMargin: '80px 0px' }
    )
    els.forEach(el => io.observe(el))
    return () => io.disconnect()
  }, [])

  // ------------------------------------------------------------------- GSAP motion
  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    gsap.registerPlugin(ScrollTrigger)
    const mm = gsap.matchMedia()

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const q = gsap.utils.selector(root)
      const vh = window.innerHeight
      const loops: gsap.core.Animation[] = []

      // Hero entrance. The <h1> and logo stay opaque (scale only) so LCP is not delayed.
      gsap
        .timeline({ defaults: { ease: 'power3.out' } })
        .from(q('[data-lantern]'), { yPercent: -70, duration: 1.2, ease: 'elastic.out(1, 0.55)', stagger: 0.15 }, 0)
        .from(q('[data-arch]'), { scale: 0.94, opacity: 0, duration: 1 }, 0)
        .from(q('[data-medallion]'), { scale: 0.72, rotate: -10, duration: 0.9, ease: 'back.out(1.8)' }, 0.1)
        .from(q('[data-plaque]'), { scale: 0.86, duration: 0.8, ease: 'back.out(1.5)' }, 0.2)
        .from(q('[data-rise]'), { y: 18, opacity: 0, duration: 0.6, stagger: 0.1 }, 0.4)

      // Brass lanterns sway on their chains; their glow breathes.
      q('[data-lantern]').forEach((el, i) => {
        loops.push(
          gsap.to(el, {
            rotation: i % 2 ? -4 : 4,
            transformOrigin: '50% 0%',
            duration: 2.4 + i * 0.5,
            ease: 'sine.inOut',
            yoyo: true,
            repeat: -1,
          })
        )
      })
      loops.push(
        gsap.to(q('[data-lantern-glow]'), {
          opacity: 0.55,
          scale: 0.9,
          duration: 1.3,
          ease: 'sine.inOut',
          yoyo: true,
          repeat: -1,
          stagger: 0.6,
        })
      )

      // Gold light sweeping across the title plaque.
      loops.push(
        gsap.fromTo(
          q('[data-shimmer]'),
          { xPercent: -160 },
          { xPercent: 260, duration: 1.5, ease: 'power2.inOut', repeat: -1, repeatDelay: 2.6, delay: 1.1 }
        )
      )

      // Snowflakes in the ribbon turn slowly.
      loops.push(gsap.to(q('[data-spin]'), { rotation: 360, duration: 12, ease: 'none', repeat: -1 }))

      // Warm embers rising out of the hero, each on its own path.
      q('[data-ember]').forEach((el, i) => {
        const dur = 2.8 + (i % 5) * 0.45
        const tl = gsap.timeline({ repeat: -1, repeatRefresh: true, delay: (i * 0.37) % 3 })
        tl.fromTo(
          el,
          { x: () => gsap.utils.random(-30, 30), y: 0, scale: () => gsap.utils.random(0.5, 1.2) },
          { x: () => '+=' + gsap.utils.random(-60, 60), y: () => -gsap.utils.random(170, 340), duration: dur, ease: 'none' },
          0
        )
          .fromTo(el, { opacity: 0 }, { opacity: () => gsap.utils.random(0.55, 1), duration: 0.6 }, 0)
          .to(el, { opacity: 0, duration: 1.1 }, dur - 1.1)
        loops.push(tl)
      })

      // Hero loops pause when the hero scrolls away.
      const hero = q('[data-hero]')[0]
      if (hero) {
        ScrollTrigger.create({
          trigger: hero,
          start: 'top bottom',
          end: 'bottom top',
          onToggle: self => loops.forEach(a => (self.isActive ? a.resume() : a.pause())),
        })
      }

      // Parallax: cool winter backdrop drifts slower than the page, hero text lifts away.
      gsap.to(q('[data-parallax]'), {
        yPercent: 22,
        ease: 'none',
        scrollTrigger: { trigger: root, start: 'top top', end: '+=900', scrub: true },
      })
      gsap.to(q('[data-hero-inner]'), {
        y: 70,
        ease: 'none',
        scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true },
      })

      // Section dividers draw outwards, headings rise.
      q('[data-section-head]').forEach(head => {
        gsap
          .timeline({ scrollTrigger: { trigger: head, start: 'top 88%', once: true } })
          .from(head.querySelectorAll('[data-line]'), { scaleX: 0, duration: 0.9, ease: 'power3.inOut' }, 0)
          .from(head.querySelectorAll('[data-head-text]'), { y: 16, opacity: 0, duration: 0.6, ease: 'power2.out' }, 0.15)
          .from(head.querySelectorAll('[data-head-flake]'), { rotation: -180, scale: 0, duration: 0.8, ease: 'back.out(2)' }, 0.1)
      })

      // Cards: those on screen at load only settle (no fade, keeps LCP);
      // the rest rise in, staggered row by row.
      const cards = q('[data-reveal]')
      const below = cards.filter(el => el.getBoundingClientRect().top > vh * 0.92)
      const above = cards.filter(el => !below.includes(el))
      gsap.from(above, { y: 28, scale: 0.97, duration: 0.9, ease: 'power3.out', stagger: 0.1, delay: 0.2, clearProps: 'transform' })
      gsap.set(below, { y: 56, scale: 0.94, opacity: 0 })
      ScrollTrigger.batch(below, {
        start: 'top 92%',
        once: true,
        onEnter: batch =>
          gsap.to(batch, {
            y: 0,
            scale: 1,
            opacity: 1,
            duration: 0.9,
            ease: 'power3.out',
            stagger: 0.12,
            clearProps: 'transform,opacity',
          }),
      })

      // Signature plates float gently, only while on screen.
      q('[data-float]').forEach((el, i) => {
        gsap.to(el, {
          y: -9,
          duration: 2.6 + i * 0.4,
          ease: 'sine.inOut',
          yoyo: true,
          repeat: -1,
          scrollTrigger: { trigger: el, toggleActions: 'play pause resume pause' },
        })
      })

      // Desktop: plates lean slightly toward the pointer.
      const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches
      const offs: (() => void)[] = []
      if (fine) {
        ;(q('[data-tilt]') as HTMLElement[]).forEach(card => {
          const img = card.querySelector<HTMLElement>('[data-tilt-target]')
          if (!img) return
          const xTo = gsap.quickTo(img, 'x', { duration: 0.6, ease: 'power3.out' })
          const yTo = gsap.quickTo(img, 'y', { duration: 0.6, ease: 'power3.out' })
          const move = (e: PointerEvent) => {
            const r = card.getBoundingClientRect()
            xTo(((e.clientX - r.left) / r.width - 0.5) * 14)
            yTo(((e.clientY - r.top) / r.height - 0.5) * 10)
          }
          const leave = () => {
            xTo(0)
            yTo(0)
          }
          card.addEventListener('pointermove', move)
          card.addEventListener('pointerleave', leave)
          offs.push(() => {
            card.removeEventListener('pointermove', move)
            card.removeEventListener('pointerleave', leave)
          })
        })
      }

      return () => offs.forEach(off => off())
    }, root)

    return () => mm.revert()
  }, [])

  const card = (r: Resolved, size: Size, i: number) => (
    <WinterCard
      key={r.winter.slug}
      item={r}
      size={size}
      priority={size === 'lg' && i === 0}
      whatsapp={whatsapp}
      onChoose={dish => setSheet({ dish, choices: getChoices(dish), groups: groupsFor(dish) })}
      needsSheet={dish => getChoices(dish).length > 0 || groupsFor(dish).length > 0}
    />
  )

  return (
    <div ref={rootRef} className={cn('kk-winter', display.variable, caps.variable)}>
      {/* layered backdrop: cool night sky, mountains, warm wood. Snow sits behind the cards. */}
      <div className="wm-sky" aria-hidden>
        <div className="wm-sky-layer" data-parallax>
          <Mountains />
        </div>
      </div>
      <Snowfall className="wm-snow" />

      <div className="wm-content">
        <Header />

        <main id="winter-menu">
          <section className="wm-hero" data-hero aria-labelledby="wm-title">
            <Lantern side="left" />
            <Lantern side="right" />
            <svg className="wm-arch" data-arch viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
              <path d="M4 100V42C4 27 18 20 30 15.5C40 11.5 46 7 50 1C54 7 60 11.5 70 15.5C82 20 96 27 96 42V100" />
              <path className="wm-arch-inner" d="M8 100V44C8 31 20 24.5 31 20C40.5 16 46.5 12 50 7C53.5 12 59.5 16 69 20C80 24.5 92 31 92 44V100" />
            </svg>

            <div className="wm-hero-inner" data-hero-inner>
              <div className="wm-medallion" data-medallion>
                <Image src="/images/kabablogo.png" alt="Kabab Kitchen" width={120} height={120} priority sizes="120px" />
              </div>
              <p className="wm-tagline" data-rise>
                Authentic Mughlai, Tandoori &amp; Fusion Delights
              </p>
              <h1 id="wm-title" className="wm-plaque" data-plaque>
                <span className="wm-plaque-text">Chef&rsquo;s Special Menu</span>
                <span className="wm-shimmer" data-shimmer aria-hidden />
              </h1>
              <p className="wm-ribbon" data-rise>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={FLAKE} alt="" width={18} height={18} data-spin />
                <span>Winter Exclusive</span>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={FLAKE} alt="" width={18} height={18} data-spin />
              </p>
              <p className="wm-trio" data-rise>
                Seasonal <span aria-hidden>&bull;</span> Hearty <span aria-hidden>&bull;</span> Comforting
              </p>
            </div>

            <div className="wm-embers" aria-hidden>
              {Array.from({ length: EMBERS }, (_, i) => (
                <span key={i} data-ember style={{ left: `${(i * 61) % 100}%` }} />
              ))}
            </div>
          </section>

          <section className="wm-section" aria-labelledby="wm-sig">
            <SectionHead id="wm-sig" eyebrow="From the tandoor & the handi" title="Chef’s Signatures" />
            <div className="wm-grid wm-grid--lg">{signature.map((r, i) => card(r, 'lg', i))}</div>
          </section>

          <section className="wm-section" aria-labelledby="wm-comfort">
            <SectionHead id="wm-comfort" eyebrow="Crisp, hot & soulful" title="Hot Bowls & Crispy Bites" />
            <div className="wm-grid wm-grid--md">{comfort.map((r, i) => card(r, 'md', i))}</div>
          </section>

          <section className="wm-section" aria-labelledby="wm-more">
            <SectionHead id="wm-more" title="More Winter Specials" />
            <div className="wm-grid wm-grid--sm">{favourite.map((r, i) => card(r, 'sm', i))}</div>
          </section>

          <p className="wm-note">
            Photos are illustrative and the dish you receive may look different. Prices and
            availability come live from our menu; dishes marked &ldquo;Ask on WhatsApp&rdquo; are
            confirmed with the kitchen first.
          </p>
        </main>
      </div>

      <WinterCartBar />
      <BottomNav />

      {sheet && (
        <DishSheet
          dish={sheet.dish}
          choices={sheet.choices}
          groups={sheet.groups}
          onClose={() => setSheet(undefined)}
        />
      )}
    </div>
  )
}

// =============================================================================

function SectionHead({ id, title, eyebrow }: { id: string; title: string; eyebrow?: string }) {
  return (
    <div className="wm-head" data-section-head>
      {eyebrow && (
        <p className="wm-eyebrow" data-head-text>{eyebrow}</p>
      )}
      <div className="wm-head-row">
        <span className="wm-line wm-line--l" data-line aria-hidden />
        <h2 id={id} className="wm-h2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={FLAKE} alt="" width={20} height={20} data-head-flake />
          <span data-head-text>{title}</span>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={FLAKE} alt="" width={20} height={20} data-head-flake />
        </h2>
        <span className="wm-line wm-line--r" data-line aria-hidden />
      </div>
    </div>
  )
}

function WinterCard({
  item,
  size,
  priority,
  whatsapp,
  onChoose,
  needsSheet,
}: {
  item: Resolved
  size: Size
  priority: boolean
  whatsapp?: string
  onChoose: (dish: Dish) => void
  needsSheet: (dish: Dish) => boolean
}) {
  const { winter, dish } = item
  const { addItem, countForDish } = useCart()
  const btnRef = useRef<HTMLButtonElement>(null)
  const choices = dish ? getChoices(dish) : []
  const price = dish ? dish.price ?? choices[0]?.price : undefined
  const outOfStock = dish?.inStock === false
  const inCart = dish ? countForDish(dish.id) : 0
  const orderable = !!dish && price != null

  const add = () => {
    if (!dish || outOfStock) return
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches && btnRef.current) {
      gsap.fromTo(btnRef.current, { scale: 0.9 }, { scale: 1, duration: 0.5, ease: 'back.out(3)', clearProps: 'transform' })
    }
    if (needsSheet(dish)) return onChoose(dish)
    addItem({
      id: dish.id,
      name: dish.name,
      price: price ?? 0,
      quantity: 1,
      image: dish.image,
      isVeg: dish.isVeg,
      lineId: makeLineId(dish.id),
    })
  }

  const enquiry = whatsapp
    ? `https://wa.me/${whatsapp}?text=${encodeURIComponent(
        `Hi Kabab Kitchen, is the Winter Exclusive ${winter.name} available today? What is the price?`
      )}`
    : undefined

  const sizes =
    size === 'lg'
      ? '(min-width: 1024px) 560px, (min-width: 768px) 50vw, 100vw'
      : size === 'md'
        ? '(min-width: 1024px) 360px, (min-width: 640px) 33vw, 50vw'
        : '(min-width: 1024px) 220px, (min-width: 640px) 33vw, 50vw'

  return (
    <article className={cn('wm-card', `wm-card--${size}`, outOfStock && 'is-out')} data-reveal data-tilt={size !== 'sm' || undefined}>
      <div className="wm-plate winter-dish" data-steam>
        <div className="wm-plate-glow" aria-hidden />
        <div className="wm-img" data-float={size === 'lg' || undefined}>
          <div className="wm-img-inner" data-tilt-target>
            <WinterImage
              src={winter.image}
              alt={winter.name}
              width={winter.width}
              height={winter.height}
              sizes={sizes}
              priority={priority}
            />
          </div>
        </div>
        <span className="winter-steam" style={{ '--sx': '34%', '--sd': '0s', '--sdur': '4.6s', '--so': 0.55 } as CSSProperties} aria-hidden />
        <span className="winter-steam" style={{ '--sx': '48%', '--sd': '-1.7s', '--sdur': '5.4s', '--so': 0.45 } as CSSProperties} aria-hidden />
        <span className="winter-steam" style={{ '--sx': '22%', '--sd': '-3.2s', '--sdur': '5s', '--so': 0.38 } as CSSProperties} aria-hidden />
        {dish?.isVeg && (
          <span className="wm-veg" title="Vegetarian">
            <Leaf className="h-3 w-3" aria-hidden />
            <span className="sr-only">Vegetarian</span>
          </span>
        )}
      </div>

      <h3 className="wm-label">
        <span>{winter.name}</span>
        {winter.subtitle && <small>{winter.subtitle}</small>}
      </h3>
      <p className="wm-desc">{winter.description}</p>

      <div className="wm-buy">
        {orderable ? (
          <>
            <p className="wm-price">
              {choices.length > 1 && <span className="wm-from">from </span>}
              <span>Rs.{price}</span>
              {choices.length > 1 && (
                <span className="wm-variants">{choices.map(c => c.label).join(' · ')}</span>
              )}
            </p>
            {outOfStock ? (
              <span className="wm-btn wm-btn--muted" role="status">
                Sold out today
              </span>
            ) : (
              <button ref={btnRef} type="button" onClick={add} className={cn('wm-btn', inCart > 0 && 'is-in')} aria-label={`Add ${winter.name} to cart`}>
                {inCart > 0 ? (
                  <>
                    <span className="wm-btn-count">{inCart}</span> in cart <Plus className="h-3.5 w-3.5" aria-hidden />
                  </>
                ) : (
                  <>
                    <Plus className="h-3.5 w-3.5" aria-hidden /> Add
                  </>
                )}
              </button>
            )}
          </>
        ) : (
          <>
            <p className="wm-price wm-price--ask">Price on request</p>
            {enquiry && (
              <a href={enquiry} target="_blank" rel="noopener noreferrer" className="wm-btn wm-btn--ghost">
                <MessageCircle className="h-3.5 w-3.5" aria-hidden /> Ask on WhatsApp
              </a>
            )}
          </>
        )}
      </div>
    </article>
  )
}

function WinterImage(props: {
  src: string
  alt: string
  width: number
  height: number
  sizes: string
  priority: boolean
}) {
  const [failed, setFailed] = useState(false)
  if (failed) {
    return (
      <div className="wm-img-fallback" role="img" aria-label={props.alt}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={FLAKE} alt="" width={40} height={40} />
      </div>
    )
  }
  return (
    <Image
      src={props.src}
      alt={props.alt}
      width={props.width}
      height={props.height}
      sizes={props.sizes}
      priority={props.priority}
      loading={props.priority ? undefined : 'lazy'}
      quality={80}
      onError={() => setFailed(true)}
    />
  )
}

/** Static checkout shortcut. Deliberately not animated. */
function WinterCartBar() {
  const { items, hydrated, lastAddedItem, getItemCount, getTotal } = useCart()
  if (!hydrated || items.length === 0 || lastAddedItem) return null
  const count = getItemCount()
  return (
    <div className="wm-cartbar">
      <span className="wm-cartbar-info">
        <ShoppingBag className="h-4 w-4" aria-hidden />
        {count} item{count > 1 ? 's' : ''} &middot; Rs.{getTotal()}
      </span>
      <Link href="/cart" className="wm-btn">
        View cart <ChevronRight className="h-3.5 w-3.5" aria-hidden />
      </Link>
    </div>
  )
}

function Lantern({ side }: { side: 'left' | 'right' }) {
  return (
    <div className={cn('wm-lantern', `wm-lantern--${side}`)} data-lantern aria-hidden>
      <span className="wm-lantern-chain" />
      <span className="wm-lantern-glow" data-lantern-glow />
      <svg viewBox="0 0 60 110" width="60" height="110">
        <defs>
          <linearGradient id={`brass-${side}`} x1="0" x2="1">
            <stop offset="0" stopColor="#8a5a1c" />
            <stop offset=".5" stopColor="#f0c873" />
            <stop offset="1" stopColor="#7a4d16" />
          </linearGradient>
          <radialGradient id={`flame-${side}`} cx=".5" cy=".55" r=".6">
            <stop offset="0" stopColor="#fff4c8" />
            <stop offset=".45" stopColor="#ffb84a" />
            <stop offset="1" stopColor="#c2561a" />
          </radialGradient>
        </defs>
        <path d="M30 2 L30 10" stroke={`url(#brass-${side})`} strokeWidth="3" />
        <path d="M14 26 Q30 4 46 26 Z" fill={`url(#brass-${side})`} />
        <rect x="12" y="25" width="36" height="5" rx="2" fill={`url(#brass-${side})`} />
        <path d="M15 30 H45 L42 82 H18 Z" fill={`url(#flame-${side})`} opacity=".92" />
        <path d="M22 30 V82 M30 30 V82 M38 30 V82" stroke="#6b4214" strokeWidth="1.6" opacity=".75" />
        <path d="M15 30 H45 L42 82 H18 Z" fill="none" stroke={`url(#brass-${side})`} strokeWidth="2.5" />
        <rect x="14" y="81" width="32" height="6" rx="2" fill={`url(#brass-${side})`} />
        <path d="M20 87 Q30 100 40 87 Z" fill={`url(#brass-${side})`} />
        <circle cx="30" cy="102" r="3" fill={`url(#brass-${side})`} />
      </svg>
    </div>
  )
}

function Mountains() {
  return (
    <svg viewBox="0 0 1440 360" preserveAspectRatio="xMidYMax slice" aria-hidden>
      <defs>
        <linearGradient id="wm-mtn" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4c6a86" stopOpacity=".55" />
          <stop offset="1" stopColor="#1b2633" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="wm-mtn2" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2c3e52" stopOpacity=".7" />
          <stop offset="1" stopColor="#190e09" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path
        fill="url(#wm-mtn)"
        d="M0 250 L140 150 L230 210 L380 90 L500 190 L620 120 L760 230 L900 80 L1040 200 L1160 130 L1300 220 L1440 140 V360 H0 Z"
      />
      <path fill="#e9f1fb" opacity=".18" d="M380 90 L350 115 L372 110 L392 122 L410 108 Z M900 80 L868 108 L892 102 L912 116 L930 100 Z" />
      <path
        fill="url(#wm-mtn2)"
        d="M0 300 L60 270 L90 285 L120 240 L150 285 L210 265 L260 290 L330 250 L420 300 L520 260 L600 300 L700 270 L790 300 L880 255 L980 300 L1080 265 L1160 295 L1250 250 L1330 290 L1440 260 V360 H0 Z"
      />
    </svg>
  )
}
