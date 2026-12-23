"use client"

import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Search, X } from 'lucide-react'
import { DishCard } from '@/components/dish-card'
import { useMenu } from '@/hooks/use-menu'
import type { Dish } from '@/types/menu'

interface SearchModalProps {
  isOpen: boolean
  onClose: () => void
}

const SUGGESTIONS = ['Momo', 'Kabab', 'Paneer', 'Chaap', 'Thali', 'Coffee']

/** Lower-case, expand the menu's "Ch." shorthand, strip punctuation. */
function normalise(s: string) {
  return s
    .toLowerCase()
    .replace(/\bch\.\s*/g, 'chicken ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Every word typed must appear somewhere in the dish (name, description or
 * category). Name matches rank first, then matches at the start of the name.
 */
function searchDishes(dishes: Dish[], categoryNames: Record<string, string>, query: string) {
  const words = normalise(query).split(' ').filter(Boolean)
  if (!words.length) return []
  const scored: { dish: Dish; score: number }[] = []
  for (const dish of dishes) {
    const name = normalise(dish.name)
    const hay = name + ' ' + normalise(dish.description) + ' ' + normalise(categoryNames[dish.category] || dish.category)
    if (!words.every(w => hay.includes(w))) continue
    let score = 0
    for (const w of words) {
      if (name.startsWith(w)) score += 3
      else if (name.split(' ').some(part => part.startsWith(w))) score += 2
      else if (name.includes(w)) score += 1
    }
    scored.push({ dish, score })
  }
  return scored.sort((a, b) => b.score - a.score).map(s => s.dish)
}

export function SearchModal({ isOpen, onClose }: SearchModalProps) {
  const data = useMenu()
  const [query, setQuery] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  const categoryNames = useMemo(
    () => Object.fromEntries(data.categories.map(c => [c.id, c.name])),
    [data.categories]
  )
  const results = useMemo(
    () => searchDishes(data.dishes, categoryNames, query),
    [data.dishes, categoryNames, query]
  )

  // Escape closes; the page behind does not scroll while searching.
  useEffect(() => {
    if (!isOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !document.querySelector('[data-dish-sheet]')) onClose()
    }
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const t = window.setTimeout(() => inputRef.current?.focus(), 30)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
      window.clearTimeout(t)
    }
  }, [isOpen, onClose])

  if (!isOpen || typeof document === 'undefined') return null

  // Portal to <body>: inside the sticky header the bottom nav would paint over it.
  return createPortal(
    <div className="fixed inset-0 z-[60] bg-background" role="dialog" aria-modal="true" aria-label="Search dishes">
      <div className="flex h-full flex-col">
        <div className="flex items-center gap-2 border-b border-border px-3 py-2.5">
          <label className="flex flex-1 items-center gap-2 rounded-lg bg-secondary px-3 py-2">
            <Search className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden />
            <span className="sr-only">Search dishes</span>
            <input
              ref={inputRef}
              type="search"
              enterKeyHint="search"
              placeholder="Search dishes, e.g. paneer, momo, seekh"
              value={query}
              onChange={e => setQuery(e.target.value)}
              className="min-w-0 flex-1 bg-transparent text-base text-foreground outline-none placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:hidden"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('')
                  inputRef.current?.focus()
                }}
                aria-label="Clear search"
                className="flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </label>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="flex h-10 w-10 items-center justify-center rounded-full text-muted-foreground hover:bg-secondary"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain px-3 py-3 pb-[calc(1rem+env(safe-area-inset-bottom))]">
          {query.trim() === '' ? (
            <div className="flex flex-col items-center pt-16 text-center">
              <Search className="mb-3 h-10 w-10 text-muted-foreground/50" aria-hidden />
              <p className="text-sm text-muted-foreground">Search the full menu</p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {SUGGESTIONS.map(s => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setQuery(s)}
                    className="rounded-full border border-border px-3 py-1.5 text-xs font-medium hover:border-primary"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ) : results.length > 0 ? (
            <>
              <p className="mb-2 text-xs text-muted-foreground" aria-live="polite">
                {results.length} {results.length === 1 ? 'dish' : 'dishes'} found
              </p>
              <div className="kk-dish-grid">
                {results.map(dish => (
                  <DishCard key={dish.id} dish={dish} />
                ))}
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center pt-16 text-center" aria-live="polite">
              <Search className="mb-3 h-10 w-10 text-muted-foreground/50" aria-hidden />
              <p className="text-sm text-muted-foreground">No dishes found for &quot;{query}&quot;</p>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  )
}
