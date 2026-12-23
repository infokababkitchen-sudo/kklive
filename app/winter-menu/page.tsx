import type { Metadata, Viewport } from 'next'
import { WinterMenuView } from '@/components/winter/winter-menu-view'
import { site } from '@/lib/site-config'

const title = 'Winter Exclusive – Chef’s Special Menu'
const description =
  'Kabab Kitchen’s seasonal winter menu: stuffed chicken tangdi keema kabab, yakhni biryani, hot soups, mutton rogan josh, dal makhni and more. Order online in ' +
  site.address.locality +
  '.'

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/winter-menu' },
  openGraph: {
    type: 'website',
    url: site.url + '/winter-menu',
    title: title + ' | ' + site.name,
    description,
    images: [
      {
        url: '/assets/winter/food/chicken-tangdi-keema-kabab.webp',
        width: 621,
        height: 621,
        alt: 'Chicken Tangdi Keema Kabab',
      },
    ],
  },
}

export const viewport: Viewport = {
  themeColor: '#190e09',
}

export default function WinterMenuPage() {
  return <WinterMenuView />
}
