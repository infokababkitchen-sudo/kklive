"use client"

import { useEffect, useMemo, useState } from 'react'
import Image from 'next/image'
import { Plus, Minus, Star, Flame, Leaf, X } from 'lucide-react'
import { isNewDish, hasRealRating } from '@/lib/dish-flags'
import { Badge } from '@/components/ui/badge'
import { useCart, makeLineId, CartAddOn } from '@/context/cart-context'
import { mediaFor } from '@/lib/menu-overrides'
import { DishMediaView } from '@/components/dish-media'
import { useMenu } from '@/hooks/use-menu'
import { Dish } from '@/types/menu'
import { cn } from '@/lib/utils'

interface DishCardProps {
  dish: Dish
  discountPercent?: number
}

type VariantKey = 'half' | 'full' | 'dry' | 'roll'
export interface Choice {
  key: VariantKey
  label: string
  price: number
  note?: string
}

interface AddOnOption {
  id: string
  name: string
  price: number
  isVeg?: boolean
}
export interface AddOnGroup {
  id: string
  name: string
  maxSelect: number
  appliesTo: string[]
  options: AddOnOption[]
}

export function getChoices(dish: Dish): Choice[] {
  if (dish.variants?.length) return dish.variants as Choice[]
  const out: Choice[] = []
  if (dish.halfPrice) out.push({ key: 'half', label: 'Half', price: dish.halfPrice })
  if (dish.fullPrice) out.push({ key: 'full', label: 'Full', price: dish.fullPrice })
  return out
}

export function DishCard({ dish, discountPercent }: DishCardProps) {
  const [open, setOpen] = useState(false)
  const { addItem, countForDish } = useCart()
  const menu = useMenu()

  const choices = getChoices(dish)
  const groups = useMemo(() => {
    const all = ((menu as unknown as { addOnGroups?: AddOnGroup[] }).addOnGroups || [])
    return all.filter(g => g.appliesTo.includes('all') || g.appliesTo.includes(dish.category))
  }, [menu, dish.category])

  const outOfStock = dish.inStock === false
  const inCart = countForDish(dish.id)

  const basePrice = dish.price ?? choices[0]?.price ?? 0
  const discounted = (p: number) =>
    discountPercent ? Math.round(p * (1 - discountPercent / 100)) : p

  const needsSheet = choices.length > 0 || groups.length > 0

  const handleAdd = () => {
    if (outOfStock) return
    if (needsSheet) return setOpen(true)
    addItem({
      id: dish.id,
      name: dish.name,
      price: discounted(basePrice),
      quantity: 1,
      image: dish.image,
      isVeg: dish.isVeg,
      lineId: makeLineId(dish.id),
    })
  }

  const isNew = isNewDish(dish)
  const showRating = hasRealRating(dish)
  const hot = dish.spiceLevel === 'hot' || dish.spiceLevel === 'medium'

  return (
    <>
      <article
        className={cn(
          'flex h-full min-w-0 flex-col overflow-hidden rounded-xl border border-border bg-card',
          outOfStock && 'opacity-60'
        )}
      >
        {/* phones: short fixed-height photo; tablets 4:3; desktop keeps the square */}
        <div className="kk-card-media relative shrink-0">
          <DishMediaView
            media={mediaFor(dish)}
            alt={dish.name}
            className={cn(outOfStock && 'grayscale')}
            sizes="(max-width: 599px) 50vw, (max-width: 767px) 33vw, (max-width: 1023px) 25vw, 17vw"
            objectPosition={dish.imagePosition}
          />

          <div className="absolute left-1.5 top-1.5 flex items-center gap-1">
            <span
              className="flex h-[18px] w-[18px] items-center justify-center rounded-[4px] bg-white/95 shadow-sm"
              title={dish.isVeg ? 'Vegetarian' : 'Non-vegetarian'}
            >
              <span
                className={cn(
                  'flex h-3 w-3 items-center justify-center rounded-[2px] border-[1.5px]',
                  dish.isVeg ? 'border-green-600' : 'border-red-600'
                )}
              >
                <span className={cn('h-1.5 w-1.5 rounded-full', dish.isVeg ? 'bg-green-600' : 'bg-red-600')} />
              </span>
              <span className="sr-only">{dish.isVeg ? 'Vegetarian' : 'Non-vegetarian'}</span>
            </span>
            {hot && (
              <span
                className="flex h-[18px] w-[18px] items-center justify-center rounded-[4px] bg-white/95 shadow-sm"
                title={dish.spiceLevel === 'hot' ? 'Spicy' : 'Medium spicy'}
              >
                <Flame
                  className={cn('h-3 w-3', dish.spiceLevel === 'hot' ? 'text-red-500' : 'text-amber-500')}
                  aria-hidden
                />
                <span className="sr-only">{dish.spiceLevel === 'hot' ? 'Spicy' : 'Medium spicy'}</span>
              </span>
            )}
            {isNew && !outOfStock && (
              <Badge className="h-[18px] bg-accent px-1.5 py-0 text-[10px] text-accent-foreground">New</Badge>
            )}
          </div>

          {discountPercent && !outOfStock && (
            <Badge className="absolute right-1.5 top-1.5 h-[18px] bg-green-600 px-1.5 py-0 text-[10px] text-white">
              {discountPercent}% OFF
            </Badge>
          )}

          {showRating && (
            <span className="absolute bottom-1.5 left-1.5 flex items-center gap-0.5 rounded-full bg-black/60 px-1.5 py-0.5 text-[10px] font-semibold text-white">
              <Star className="h-2.5 w-2.5 fill-amber-400 text-amber-400" aria-hidden />
              {dish.rating}
              <span className="font-normal opacity-80">({dish.reviews})</span>
            </span>
          )}

          {outOfStock && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/40">
              <span className="rounded-full bg-background px-3 py-1 text-xs font-semibold">Out of stock</span>
            </div>
          )}
        </div>

        <div className="flex flex-1 flex-col p-2.5 md:p-3">
          <h3 className="line-clamp-2 text-[14px] font-semibold leading-[1.25] md:text-[15px]">
            {dish.name}
          </h3>
          <p className="mt-1 line-clamp-2 min-h-[2.7em] text-[12px] leading-[1.35] text-muted-foreground">
            {dish.description}
          </p>

          <div className="mt-auto flex items-end justify-between gap-1.5 pt-2">
            <div className="min-w-0 leading-none">
              {discountPercent ? (
                <>
                  <span className="block text-[10px] text-muted-foreground line-through">Rs.{basePrice}</span>
                  <span className="text-[15px] font-bold text-primary">Rs.{discounted(basePrice)}</span>
                </>
              ) : (
                <>
                  {choices.length > 1 && (
                    <span className="block text-[10px] text-muted-foreground">from</span>
                  )}
                  <span className="text-[15px] font-bold text-primary">Rs.{basePrice}</span>
                </>
              )}
            </div>

            {!outOfStock && (
              <button
                onClick={handleAdd}
                aria-label={inCart > 0 ? `${dish.name}: ${inCart} in cart, add more` : `Add ${dish.name}`}
                className={cn(
                  // 34px visible, 44px touch area via the ::after inset
                  'relative flex h-[34px] shrink-0 items-center justify-center gap-1 rounded-lg px-3 text-xs font-semibold shadow-sm',
                  'after:absolute after:-inset-[5px] after:content-[""]',
                  inCart > 0
                    ? 'border border-primary bg-background text-primary'
                    : 'bg-primary text-primary-foreground'
                )}
              >
                {inCart > 0 ? (
                  <>
                    <span className="text-sm font-bold">{inCart}</span>
                    <Plus className="h-3.5 w-3.5" aria-hidden />
                  </>
                ) : (
                  <>
                    <Plus className="h-3.5 w-3.5" aria-hidden />
                    Add
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </article>

      {open && (
        <DishSheet
          dish={dish}
          choices={choices}
          groups={groups}
          discountPercent={discountPercent}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  )
}

// ---------------------------------------------------------------- the sheet
export function DishSheet({
  dish,
  choices,
  groups,
  discountPercent,
  onClose,
}: {
  dish: Dish
  choices: Choice[]
  groups: AddOnGroup[]
  discountPercent?: number
  onClose: () => void
}) {
  const { addItem } = useCart()
  const [variant, setVariant] = useState<Choice | undefined>(choices[0])
  const [picked, setPicked] = useState<Record<string, AddOnOption[]>>({})
  const [request, setRequest] = useState('')
  const [qty, setQty] = useState(1)

  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [])

  const toggle = (group: AddOnGroup, option: AddOnOption) => {
    setPicked(prev => {
      const cur = prev[group.id] || []
      const has = cur.some(o => o.id === option.id)
      if (has) return { ...prev, [group.id]: cur.filter(o => o.id !== option.id) }
      return { ...prev, [group.id]: [...cur, option] }
    })
  }

  const addOns: CartAddOn[] = Object.values(picked)
    .flat()
    .map(o => ({ id: o.id, name: o.name, price: o.price }))

  const base = variant?.price ?? dish.price ?? 0
  const unit = base + addOns.reduce((s, a) => s + a.price, 0)
  const unitAfter = discountPercent ? Math.round(unit * (1 - discountPercent / 100)) : unit
  const total = unitAfter * qty

  const confirm = () => {
    addItem({
      id: dish.id,
      name: dish.name,
      price: unitAfter,
      quantity: qty,
      size: variant?.key,
      image: dish.image,
      isVeg: dish.isVeg,
      addOns: addOns.length ? addOns : undefined,
      cookingRequest: request.trim() || undefined,
      lineId: makeLineId(dish.id, variant?.key, addOns, request),
    })
    onClose()
  }

  return (
    <div className="fixed inset-0 z-[80]" data-dish-sheet>
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <div className="absolute bottom-0 left-0 right-0 mx-auto flex max-h-[92dvh] max-w-lg flex-col rounded-t-2xl bg-background">
        <div className="flex shrink-0 items-center justify-between border-b px-4 py-3">
          <div className="flex min-w-0 items-center gap-2">
            <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-lg">
              <DishMediaView media={mediaFor(dish)} alt="" sizes="36px" />
            </div>
            <h2 className="truncate text-base font-bold">{dish.name}</h2>
          </div>
          <button
            onClick={onClose}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted"
          >
            <X className="h-5 w-5 text-muted-foreground" />
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto overscroll-contain p-4">
          <p className="text-sm text-muted-foreground">{dish.description}</p>

          {choices.length > 0 && (
            <section className="rounded-xl border">
              <div className="border-b px-3 py-2">
                <p className="text-sm font-semibold">Choose portion</p>
                <p className="text-xs text-muted-foreground">Required &middot; select 1 option</p>
              </div>
              {choices.map(c => (
                <button
                  key={c.key}
                  onClick={() => setVariant(c)}
                  className="flex w-full items-center justify-between gap-3 border-b px-3 py-2.5 text-left last:border-b-0"
                >
                  <span className="min-w-0">
                    <span className="block text-sm">{c.label}</span>
                    {c.note && (
                      <span className="block text-xs text-muted-foreground">{c.note}</span>
                    )}
                  </span>
                  <span className="flex shrink-0 items-center gap-2">
                    <span className="text-sm font-semibold">Rs.{c.price}</span>
                    <span
                      className={cn(
                        'flex h-4 w-4 items-center justify-center rounded-full border-2',
                        variant?.key === c.key ? 'border-primary' : 'border-muted-foreground/40'
                      )}
                    >
                      {variant?.key === c.key && (
                        <span className="h-2 w-2 rounded-full bg-primary" />
                      )}
                    </span>
                  </span>
                </button>
              ))}
            </section>
          )}

          {groups.map(g => {
            const cur = picked[g.id] || []
            return (
              <section key={g.id} className="rounded-xl border">
                <div className="border-b px-3 py-2">
                  <p className="text-sm font-semibold">{g.name}</p>
                  <p className="text-xs text-muted-foreground">Optional</p>
                </div>
                {g.options.map(o => {
                  const on = cur.some(x => x.id === o.id)
                  return (
                    <button
                      key={o.id}
                      onClick={() => toggle(g, o)}
                      className="flex w-full items-center justify-between gap-3 border-b px-3 py-2.5 text-left last:border-b-0"
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        {o.isVeg && <Leaf className="h-3 w-3 shrink-0 text-green-600" />}
                        <span className="truncate text-sm">{o.name}</span>
                      </span>
                      <span className="flex shrink-0 items-center gap-2">
                        <span className="text-sm font-semibold">+Rs.{o.price}</span>
                        <span
                          className={cn(
                            'flex h-4 w-4 items-center justify-center rounded border-2',
                            on ? 'border-primary bg-primary' : 'border-muted-foreground/40'
                          )}
                        >
                          {on && <span className="text-[10px] font-bold text-white">&#10003;</span>}
                        </span>
                      </span>
                    </button>
                  )
                })}
              </section>
            )
          })}

          <section className="rounded-xl border p-3">
            <p className="text-sm font-semibold">Add a cooking request</p>
            <p className="text-xs text-muted-foreground">
              The kitchen will try its best. Refunds are not possible for these requests.
            </p>
            <textarea
              value={request}
              maxLength={120}
              onChange={e => setRequest(e.target.value)}
              placeholder="e.g. Don't make it too spicy"
              className="mt-2 w-full resize-none rounded-lg border bg-background p-2 text-sm"
              rows={2}
            />
            <div className="mt-1 flex flex-wrap gap-1.5">
              {['Less spicy', 'Extra spicy', 'No onion', 'Well done'].map(t => (
                <button
                  key={t}
                  onClick={() => setRequest(t)}
                  className="rounded-full border px-2.5 py-1 text-xs"
                >
                  {t}
                </button>
              ))}
            </div>
          </section>
        </div>

        <div className="flex shrink-0 items-center gap-3 border-t p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
          <div className="flex items-center gap-3 rounded-xl border px-3 py-2">
            <button onClick={() => setQty(q => Math.max(1, q - 1))} aria-label="Decrease">
              <Minus className="h-4 w-4 text-primary" />
            </button>
            <span className="w-4 text-center text-sm font-bold">{qty}</span>
            <button onClick={() => setQty(q => q + 1)} aria-label="Increase">
              <Plus className="h-4 w-4 text-primary" />
            </button>
          </div>
          <button
            onClick={confirm}
            className="flex-1 rounded-xl bg-primary px-4 py-3 text-sm font-bold text-primary-foreground"
          >
            Add item &middot; Rs.{total}
          </button>
        </div>
      </div>
    </div>
  )
}
