import type { Metadata } from 'next'
import { GamesView } from '@/components/pages/GamesView'

// Hidden page: not in the menu, sitemap or site search. Share the address directly: /games/
export const metadata: Metadata = {
  title: 'Mini Games',
  robots: { index: false, follow: false },
}

export default function Page() {
  return <GamesView />
}
