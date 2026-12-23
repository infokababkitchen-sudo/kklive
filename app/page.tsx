"use client"

import { useState, useMemo, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { Header } from '@/components/header'
import { AnnouncementBar } from '@/components/announcement-bar'
import { BottomNav } from '@/components/bottom-nav'
import { CategoryTabs } from '@/components/category-tabs'
import { FilterChips, FilterType } from '@/components/filter-chips'
import { DishCard } from '@/components/dish-card'
import { SurpriseMePopup } from '@/components/surprise-me-popup'
import { FeaturedCarousel } from '@/components/featured-carousel'
import { useCart } from '@/context/cart-context'
import { useMenu } from '@/hooks/use-menu'
import { MenuData, Dish } from '@/types/menu'
import Image from 'next/image'
import { Minus, ChevronRight } from 'lucide-react'
import { isNewDish } from '@/lib/dish-flags'
import { useCssVarHeight } from '@/hooks/use-css-var-height'


export default function MenuPage() {
  const data = useMenu()
  const [activeCategory, setActiveCategory] = useState('all')
  const [activeFilters, setActiveFilters] = useState<FilterType[]>([])
  const [showSurpriseMe, setShowSurpriseMe] = useState(false)
  const [hasShownSurpriseMe, setHasShownSurpriseMe] = useState(false)
  const { items, removeItem } = useCart()
  const router = useRouter()
  const stripRef = useRef<HTMLDivElement>(null)
  useCssVarHeight(stripRef, '--kk-strip-h', items.length > 0)

  // Show surprise me popup after 3 seconds on first load
  // Show the Kuch Bhi popup once per visit. React state alone resets on every
  // navigation back to the home page, so remember it for the session.
  useEffect(() => {
    if (hasShownSurpriseMe) return
    let seen = false
    try {
      seen = sessionStorage.getItem('kk-kuchbhi-seen') === '1'
    } catch {
      seen = false
    }
    if (seen) {
      setHasShownSurpriseMe(true)
      return
    }
    const timer = setTimeout(() => {
      setShowSurpriseMe(true)
      setHasShownSurpriseMe(true)
      try {
        sessionStorage.setItem('kk-kuchbhi-seen', '1')
      } catch {
        // private mode: it will simply show again next load
      }
    }, 3000)
    return () => clearTimeout(timer)
  }, [hasShownSurpriseMe])

  const handleFilterToggle = (filter: FilterType) => {
    setActiveFilters(prev => {
      if (prev.includes(filter)) {
        return prev.filter(f => f !== filter)
      }
      // If selecting veg, remove non-veg and vice versa
      if (filter === 'veg') {
        return [...prev.filter(f => f !== 'non-veg'), filter]
      }
      if (filter === 'non-veg') {
        return [...prev.filter(f => f !== 'veg'), filter]
      }
      return [...prev, filter]
    })
  }

  const dishCounts = useMemo(() => {
    const counts: Record<string, number> = { all: data.dishes.length }
    data.categories.forEach(cat => {
      if (cat.id !== 'all') {
        counts[cat.id] = data.dishes.filter(d => d.category === cat.id).length
      }
    })
    return counts
  }, [data])

  const filteredDishes = useMemo(() => {
    let dishes = data.dishes

    // Filter by category
    if (activeCategory !== 'all') {
      dishes = dishes.filter(d => d.category === activeCategory)
    }

    // Filter by veg/non-veg
    if (activeFilters.includes('veg')) {
      dishes = dishes.filter(d => d.isVeg)
    }
    if (activeFilters.includes('non-veg')) {
      dishes = dishes.filter(d => !d.isVeg)
    }

    // Filter by popular
    if (activeFilters.includes('popular')) {
      dishes = dishes.filter(d => d.isPopular)
    }

    // Filter by new
    if (activeFilters.includes('new')) {
      dishes = dishes.filter(d => isNewDish(d))
    }

    return dishes
  }, [data, activeCategory, activeFilters])

  const anyNew = useMemo(() => data.dishes.some(d => isNewDish(d)), [data])

  const popularDishes = filteredDishes.filter(d => d.isPopular)
  const regularDishes = filteredDishes.filter(d => !d.isPopular)

  return (
    <div
      className="min-h-screen bg-background"
      // clears the bottom nav and, when the cart has items, the checkout strip
      style={{ paddingBottom: 'calc(var(--kk-nav-h, 5rem) + var(--kk-strip-h, 0px) + 12px)' }}
    >
      <Header />
      <AnnouncementBar />
      
      {/* Selected dishes strip above the bottom nav */}
      {items.length > 0 && (
        <div
          ref={stripRef}
          style={{ bottom: 'var(--kk-nav-h, 5rem)' }}
          className="fixed left-0 right-0 z-40 border-t border-border bg-background"
        >
          <div className="flex items-center gap-2 px-3 py-2">
            <div className="flex flex-1 gap-1.5 overflow-x-auto scrollbar-hide">
              {items.map(item => (
                <div key={item.lineId} className="relative shrink-0 pt-1.5 pr-1.5">
                  <div className="h-9 w-9 overflow-hidden rounded-md border border-primary">
                    <Image
                      src={item.image}
                      alt={item.name}
                      width={36}
                      height={36}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <span className="absolute bottom-0 left-0 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-primary px-0.5 text-[9px] font-bold text-primary-foreground">
                    {item.quantity}
                  </span>
                  <button
                    onClick={() => removeItem(item.lineId)}
                    aria-label={`Remove ${item.name}`}
                    className="absolute top-0 right-0 flex h-4 w-4 items-center justify-center rounded-full bg-foreground text-background shadow"
                  >
                    <Minus className="h-2.5 w-2.5" />
                  </button>
                </div>
              ))}
            </div>
            <button
              onClick={() => router.push('/cart')}
              className="flex shrink-0 items-center gap-1 rounded-lg bg-primary px-3 py-2 text-xs font-bold text-primary-foreground"
            >
              Checkout
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
      
      <CategoryTabs
        categories={data.categories}
        activeCategory={activeCategory}
        onCategoryChange={setActiveCategory}
        dishCounts={dishCounts}
      />

      <FilterChips
        activeFilters={activeFilters}
        onFilterToggle={handleFilterToggle}
        hidden={anyNew ? [] : ['new']}
      />

      {/* Featured Carousel - Replaces first 50% promo */}
      <FeaturedCarousel />

      {/* Popular Items Section */}
      {popularDishes.length > 0 && !activeFilters.includes('new') && (
        <section className="px-3 py-3 md:px-4 md:py-4">
          <div className="flex items-center gap-2 mb-3 md:mb-4">
            <div className="w-1 h-5 bg-primary rounded-full" />
            <h2 className="text-lg font-bold text-foreground">Popular Items</h2>
          </div>
          <div className="kk-dish-grid">
            {popularDishes.slice(0, 6).map(dish => (
              <DishCard key={dish.id} dish={dish} />
            ))}
          </div>
        </section>
      )}

      {/* All Items Section */}
      <section className="px-3 py-3 md:px-4 md:py-4">
        <div className="flex items-center gap-2 mb-3 md:mb-4">
          <div className="w-1 h-5 bg-primary rounded-full" />
          <h2 className="text-lg font-bold text-foreground">
            {activeCategory === 'all' ? 'All Items' : data.categories.find(c => c.id === activeCategory)?.name}
          </h2>
          <span className="text-sm text-muted-foreground">({filteredDishes.length})</span>
        </div>
        {filteredDishes.length > 0 ? (
          <div className="kk-dish-grid">
            {filteredDishes.map(dish => (
              <DishCard key={dish.id} dish={dish} />
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <p className="text-muted-foreground">No dishes found with the selected filters</p>
          </div>
        )}
      </section>

      <BottomNav />
      {showSurpriseMe && <SurpriseMePopup onClose={() => setShowSurpriseMe(false)} />}
    </div>
  )
}
