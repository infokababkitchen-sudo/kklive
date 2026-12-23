/**
 * Winter Exclusive menu.
 *
 * Each winter dish is tied to an existing catalog product by its id in
 * data/menu.json. Prices, variants, add-ons and stock always come from the
 * live catalog (menu.json + admin overrides), never from this file.
 *
 * productId: null means the dish has no catalog product yet. It is shown with
 * an "Ask on WhatsApp" button and no price until you set the id here.
 * Match ids by hand: do not guess.
 *
 * Images are illustrative crops from the winter kit, not photos of the actual
 * serving. Replace them with approved photography before production.
 */

export type WinterSection = 'signature' | 'comfort' | 'favourite'

export interface WinterDish {
  slug: string
  name: string
  /** Optional second line under the name, e.g. "(Winter Cut)" */
  subtitle?: string
  description: string
  image: string
  /** Natural size of the image file, so next/image reserves space (no CLS). */
  width: number
  height: number
  section: WinterSection
  productId: number | null
  /**
   * Catalog products that look close but were NOT linked, because the name or
   * recipe differs. Shown nowhere; kept here for whoever configures the menu.
   */
  candidates?: number[]
}

const IMG = '/assets/winter/food/'

export const winterDishes: WinterDish[] = [
  // ---------------------------------------------------------- chef's signatures
  {
    slug: 'chicken-tangdi-keema-kabab',
    name: 'Ch. Tangdi Keema Kabab',
    description:
      'Juicy chicken drumstick stuffed with chicken keema, malai and mild spices, topped with cream and butter.',
    image: IMG + 'chicken-tangdi-keema-kabab.webp',
    width: 621,
    height: 621,
    section: 'signature',
    // "Chicken Tangadi Keema": drumsticks stuffed with spiced minced keema.
    productId: 32,
  },
  {
    slug: 'chicken-yakhni-biryani',
    name: 'Ch. Yakhni Biryani',
    description:
      'Long-grain rice cooked in a slow-simmered chicken yakhni with whole spices, served in the handi.',
    image: IMG + 'chicken-yakhni-biryani.webp',
    width: 621,
    height: 621,
    section: 'signature',
    productId: null,
  },

  // ------------------------------------------------------------- crispy & soups
  {
    slug: 'chicken-hot-and-crispy',
    name: 'Chicken Hot and Crispy',
    description: 'Golden fried chicken with a crackling, well-seasoned crust.',
    image: IMG + 'chicken-hot-and-crispy.webp',
    width: 621,
    height: 621,
    section: 'comfort',
    productId: null,
    // 39 Hot & Crispy Wings, 37 Crispy Chicken Bucket
    candidates: [39, 37],
  },
  {
    slug: 'chicken-soup',
    name: 'Chicken Soup',
    description: 'A warming bowl of creamy chicken soup with shredded chicken and herbs.',
    image: IMG + 'chicken-soup.webp',
    width: 621,
    height: 621,
    section: 'comfort',
    productId: null,
  },
  {
    slug: 'kharode-ka-soup',
    name: 'Kharode Ka Soup',
    description: 'Traditional trotter soup, slow-simmered for a rich, peppery broth.',
    image: IMG + 'kharode-ka-soup.webp',
    width: 359,
    height: 176,
    section: 'comfort',
    productId: null,
  },

  // ------------------------------------------------------- more winter specials
  {
    slug: 'mutton-rogan-josh',
    name: 'Mutton Rogan Josh',
    description: 'Mutton slow-cooked in a Kashmiri-style red gravy.',
    image: IMG + 'mutton-rogan-josh.webp',
    width: 207,
    height: 154,
    section: 'favourite',
    productId: 74,
  },
  {
    slug: 'tandoori-chicken',
    name: 'Tandoori Chicken',
    subtitle: '(Winter Cut)',
    description: 'Chicken marinated in yoghurt and spices, charred in the tandoor.',
    image: IMG + 'tandoori-chicken.webp',
    width: 237,
    height: 157,
    section: 'favourite',
    productId: null,
    // 12 Ch. Tandoori Kabab, 33 Chicken Tandoori Tikka
    candidates: [12, 33],
  },
  {
    slug: 'seekh-kabab-platter',
    name: 'Seekh Kabab Platter',
    description: 'Seekh kababs off the grill with onion rings and mint.',
    image: IMG + 'seekh-kabab-platter.webp',
    width: 228,
    height: 152,
    section: 'favourite',
    productId: null,
    // 72 Chicken Seekh Kabab, 73 Mutton Seekh Kabab (both served in gravy)
    candidates: [72, 73],
  },
  {
    slug: 'kadai-paneer',
    name: 'Kadai Paneer',
    description: 'Paneer with capsicum and freshly crushed kadai spices.',
    image: IMG + 'kadai-paneer.webp',
    width: 228,
    height: 152,
    section: 'favourite',
    productId: 53,
  },
  {
    slug: 'dal-makhni',
    name: 'Dal Makhni',
    description: 'Black lentils simmered slow with butter and cream.',
    image: IMG + 'dal-makhni.webp',
    width: 225,
    height: 152,
    section: 'favourite',
    productId: 49,
  },
]

export const WINTER_ROUTE = '/winter-menu'
