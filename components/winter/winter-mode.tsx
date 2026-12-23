"use client"

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { usePathname, useRouter } from 'next/navigation'
import dynamic from 'next/dynamic'
import { WINTER_ROUTE } from '@/lib/winter-menu'
import './winter.css'

// GSAP is not in the main bundle: the splash chunk is fetched in idle time
// once the switch is on screen (see warmUp), so a click starts it instantly.
const loadSplash = () => import('./winter-splash')
const WinterSplash = dynamic(() => loadSplash().then(m => m.WinterSplash), { ssr: false })

/** localStorage: 'on' | 'off'. Survives visits. */
const PREF_KEY = 'kk-winter-mode'
/** sessionStorage: route to go back to when Winter Mode is switched off. */
const RETURN_KEY = 'kk-winter-return'
/** sessionStorage: winter menu already shown this visit, so don't auto-open it again. */
const SEEN_KEY = 'kk-winter-seen'
/** sessionStorage: splash already played this visit. */
const SPLASH_KEY = 'kk-winter-splash'

function read(store: 'local' | 'session', key: string) {
  try {
    return (store === 'local' ? localStorage : sessionStorage).getItem(key)
  } catch {
    return null
  }
}
function write(store: 'local' | 'session', key: string, value: string) {
  try {
    ;(store === 'local' ? localStorage : sessionStorage).setItem(key, value)
  } catch {
    // private mode / storage blocked: the toggle still works for this page view
  }
}

interface WinterModeContext {
  on: boolean
  /** true while the splash is playing; the switch ignores clicks meanwhile */
  busy: boolean
  toggle: () => void
  /** The switch calls this on mount; true once, after a mode change, to restore focus. */
  takeFocus: () => boolean
  /** Preload the splash code and the winter route (idle time, hover, focus). */
  warmUp: () => void
}

const Ctx = createContext<WinterModeContext | null>(null)

export function WinterModeProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const onWinterPage = pathname === WINTER_ROUTE

  // Server and first client render agree: ON only on the winter route.
  // The saved preference is applied after mount, so there is no hydration mismatch.
  const [on, setOn] = useState(onWinterPage)
  const [ready, setReady] = useState(false)
  const [busy, setBusy] = useState(false)
  const [splash, setSplash] = useState(false)
  const focusPending = useRef(false)

  useEffect(() => {
    if (read('local', PREF_KEY) === 'on') setOn(true)
    setReady(true)
  }, [])

  useEffect(() => {
    if (!ready) return
    if (onWinterPage) {
      // Arriving on the winter menu (toggle, direct link, back/forward) means Winter Mode is on.
      setOn(true)
      write('local', PREF_KEY, 'on')
      write('session', SEEN_KEY, '1')
      return
    }
    // Preference saved as ON: open the winter menu once per visit, from the home page only,
    // without the splash. Never on back/forward later in the visit, so nobody gets trapped.
    if (pathname === '/' && read('local', PREF_KEY) === 'on' && !read('session', SEEN_KEY)) {
      write('session', SEEN_KEY, '1')
      router.replace(WINTER_ROUTE)
    }
  }, [pathname, onWinterPage, ready, router])

  const toggle = useCallback(() => {
    if (busy) return

    if (!on) {
      setOn(true)
      write('local', PREF_KEY, 'on')
      if (onWinterPage) return
      write('session', RETURN_KEY, window.location.pathname + window.location.search)
      focusPending.current = true

      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      if (reduced || read('session', SPLASH_KEY)) {
        router.push(WINTER_ROUTE)
        return
      }
      write('session', SPLASH_KEY, '1')
      router.prefetch(WINTER_ROUTE)
      setBusy(true)
      setSplash(true)
      return
    }

    setOn(false)
    write('local', PREF_KEY, 'off')
    if (onWinterPage) {
      focusPending.current = true
      const back = read('session', RETURN_KEY)
      router.push(back && back !== WINTER_ROUTE ? back : '/')
    }
  }, [busy, on, onWinterPage, router])

  const takeFocus = useCallback(() => {
    if (!focusPending.current) return false
    focusPending.current = false
    return true
  }, [])

  const warmed = useRef(false)
  const warmUp = useCallback(() => {
    if (warmed.current) return
    warmed.current = true
    loadSplash().catch(() => {
      warmed.current = false
    })
    router.prefetch(WINTER_ROUTE)
  }, [router])

  const navigate = useCallback(() => router.push(WINTER_ROUTE), [router])
  const finish = useCallback(() => {
    setSplash(false)
    setBusy(false)
  }, [])

  return (
    <Ctx.Provider value={{ on, busy, toggle, takeFocus, warmUp }}>
      {children}
      {splash && <WinterSplash arrived={onWinterPage} onNavigate={navigate} onDone={finish} />}
    </Ctx.Provider>
  )
}

export function useWinterMode() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useWinterMode must be used within WinterModeProvider')
  return ctx
}
