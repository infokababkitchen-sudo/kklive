"use client"

import { useEffect, type RefObject } from 'react'

/**
 * Publishes an element's rendered height as a CSS variable on <html>, e.g.
 * --kk-nav-h, so fixed bars and page padding can stack on it exactly
 * (safe-area insets and font scaling included). Removed on unmount.
 */
export function useCssVarHeight(
  ref: RefObject<HTMLElement | null>,
  name: string,
  active = true,
  /** change this when ref moves to another element, e.g. a different step's footer */
  watch?: unknown
) {
  useEffect(() => {
    const el = ref.current
    const root = document.documentElement
    if (!el || !active) {
      root.style.removeProperty(name)
      return
    }
    const set = () => root.style.setProperty(name, Math.ceil(el.getBoundingClientRect().height) + 'px')
    set()
    const ro = new ResizeObserver(set)
    ro.observe(el)
    return () => {
      ro.disconnect()
      root.style.removeProperty(name)
    }
  }, [ref, name, active, watch])
}
