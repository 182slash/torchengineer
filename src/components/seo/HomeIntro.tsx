'use client'

import Link from 'next/link'
import { useLanguage } from '@/lib/i18n/LanguageContext'

const COPY = {
  id: {
    h2: 'Torch | mitra IT engineering di Jakarta',
    p1: 'Torch Engineer membantu bisnis di Indonesia membangun, mengamankan, dan mengembangkan sistem IT mereka: mulai dari infrastruktur jaringan, keamanan siber, pengembangan software dan website, hingga otomasi berbasis AI.',
    p2: 'Kami juga menyediakan perangkat keras penghapus data (data eraser) dan duplikator untuk kebutuhan pemerintah, pusat data, keuangan, dan layanan kesehatan.',
    links: [
      ['/services/', 'Layanan IT kami'],
      ['/hardware/', 'Data eraser & duplikator'],
      ['/archive/', 'Arsip proyek'],
      ['/articles/', 'Artikel teknologi'],
      ['/contact/', 'Mulai proyek Anda'],
    ],
  },
  en: {
    h2: 'Torch | IT engineering partner in Jakarta',
    p1: 'Torch Engineer helps businesses in Indonesia build, secure and grow their IT systems: network infrastructure, cybersecurity, software and website development, and AI-driven automation.',
    p2: 'We also supply data erasure and duplication hardware for government, data centres, finance and healthcare.',
    links: [
      ['/services/', 'Our IT services'],
      ['/hardware/', 'Data erasers & duplicators'],
      ['/archive/', 'Project archive'],
      ['/articles/', 'Technology articles'],
      ['/contact/', 'Start your project'],
    ],
  },
} as const

/** Crawlable intro for the home page. Visible on mobile (the page scrolls there); on desktop the hub is a fixed one-screen layout, so it stays screen-reader/crawler-only. */
export function HomeIntro() {
  const { locale } = useLanguage()
  const c = COPY[locale]
  return (
    <section aria-labelledby="home-intro" className="home-intro relative z-10 px-5 pt-4 sm:px-8 lg:sr-only">
      <div className="mx-auto max-w-2xl">
        <h2 id="home-intro" className="t-display text-[clamp(1.3rem,4.5vw,1.8rem)]">{c.h2}</h2>
        <p className="mt-4 text-sm leading-relaxed" style={{ color: 'var(--muted)' }}>{c.p1}</p>
        <p className="mt-3 text-sm leading-relaxed" style={{ color: 'var(--muted)' }}>{c.p2}</p>
        <ul className="mt-5 flex list-none flex-wrap gap-x-5 gap-y-2 p-0 text-sm">
          {c.links.map(([href, label]) => (
            <li key={href}><Link href={href} className="underline underline-offset-4">{label}</Link></li>
          ))}
        </ul>
      </div>
    </section>
  )
}
