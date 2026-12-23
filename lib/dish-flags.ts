import type { Dish } from '@/types/menu'

/** How long a dish counts as "New" after its addedOn date. */
export const NEW_FOR_DAYS = 30

/**
 * "New" only when backed by a real date. The old isNew flag alone was set on
 * almost every dish with no date behind it, so it is no longer shown by itself.
 */
export function isNewDish(dish: Pick<Dish, 'addedOn'>, now = new Date()): boolean {
  if (!dish.addedOn) return false
  const added = new Date(dish.addedOn + (dish.addedOn.length === 10 ? 'T00:00:00' : ''))
  if (Number.isNaN(added.getTime())) return false
  const age = (now.getTime() - added.getTime()) / 86_400_000
  return age >= 0 && age <= NEW_FOR_DAYS
}

/** Ratings are shown only when there are actual reviews behind them. */
export function hasRealRating(dish: Pick<Dish, 'rating' | 'reviews'>): boolean {
  return dish.reviews > 0 && dish.rating > 0
}
