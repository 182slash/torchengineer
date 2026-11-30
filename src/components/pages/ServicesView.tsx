'use client'

import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { PageShell } from '@/components/ui/PageShell'
import { useLanguage } from '@/lib/i18n/LanguageContext'

type Item = { title: string; description: string }
type L = { en: string; id: string }

/** Display layer: 4 groups, 11 disciplines. Item copy (3 per discipline) still comes from translations. */
export const GROUPS: { key: string; name: L; lead: L; items: string[] }[] = [
  {
    key: 'build', name: { en: 'Build', id: 'Bangun' },
    lead: { en: 'Software, websites and stores, tested before your users see them.', id: 'Software, website, dan toko online yang diuji sebelum sampai ke pengguna.' },
    items: ['software', 'website', 'ecommerce', 'qa'],
  },
  {
    key: 'run', name: { en: 'Run and protect', id: 'Jalankan dan lindungi' },
    lead: { en: 'The networks and platforms underneath, kept fast, stable and secure.', id: 'Jaringan dan platform di baliknya, dijaga tetap cepat, stabil, dan aman.' },
    items: ['network', 'cloud', 'security'],
  },
  {
    key: 'think', name: { en: 'Understand', id: 'Pahami' },
    lead: { en: 'Turn your data and repetitive work into decisions and time saved.', id: 'Ubah data dan pekerjaan berulang menjadi keputusan dan waktu yang terhemat.' },
    items: ['ai', 'data', 'osint'],
  },
  {
    key: 'grow', name: { en: 'Grow and steer', id: 'Tumbuh dan arahkan' },
    lead: { en: 'Get found, then make the right technology calls as you scale.', id: 'Mudah ditemukan, lalu ambil keputusan teknologi yang tepat saat bisnis berkembang.' },
    items: ['seo', 'consulting'],
  },
]

export const META: Record<string, { name: L; tag: L }> = {
  software: { name: { en: 'Software', id: 'Perangkat lunak' }, tag: { en: 'Custom applications, from mobile apps to enterprise systems.', id: 'Aplikasi khusus, dari aplikasi seluler hingga sistem enterprise.' } },
  website: { name: { en: 'Website', id: 'Website' }, tag: { en: 'Fast, responsive sites that look like your business.', id: 'Website cepat dan responsif yang mencerminkan bisnis Anda.' } },
  ecommerce: { name: { en: 'E-commerce', id: 'E-commerce' }, tag: { en: 'Online stores where orders, payments and shipping just flow.', id: 'Toko online dengan pesanan, pembayaran, dan pengiriman yang mengalir lancar.' } },
  qa: { name: { en: 'Testing and QA', id: 'Pengujian dan QA' }, tag: { en: 'Defects found in testing, not by your customers.', id: 'Cacat ditemukan saat pengujian, bukan oleh pelanggan.' } },
  network: { name: { en: 'Network', id: 'Jaringan' }, tag: { en: 'Wired and wireless infrastructure that stays up.', id: 'Infrastruktur kabel dan nirkabel yang selalu menyala.' } },
  cloud: { name: { en: 'Cloud and DevOps', id: 'Cloud dan DevOps' }, tag: { en: 'Move, automate and scale without the downtime.', id: 'Pindah, otomatiskan, dan skalakan tanpa downtime.' } },
  security: { name: { en: 'Cybersecurity', id: 'Keamanan siber' }, tag: { en: 'Find the weak points before someone else does.', id: 'Temukan titik lemah sebelum orang lain menemukannya.' } },
  ai: { name: { en: 'AI solutions', id: 'Solusi AI' }, tag: { en: 'Automation, prediction and assistants built on your own workflows.', id: 'Otomasi, prediksi, dan asisten yang dibangun dari alur kerja Anda.' } },
  data: { name: { en: 'Data and BI', id: 'Data dan BI' }, tag: { en: 'One reliable source of truth, and dashboards people actually read.', id: 'Satu sumber data yang andal, dengan dasbor yang benar-benar dibaca.' } },
  osint: { name: { en: 'OSINT Lead Investigation', id: 'Investigasi Lead OSINT' }, tag: { en: 'Lawful open-source research that turns a tip into verified, source-backed leads.', id: 'Riset sumber terbuka yang sah, mengubah informasi awal menjadi lead terverifikasi dan berbukti sumber.' } },
  seo: { name: { en: 'SEO', id: 'SEO' }, tag: { en: 'Be found by the right people, then measure what works.', id: 'Ditemukan orang yang tepat, lalu ukur apa yang berhasil.' } },
  consulting: { name: { en: 'IT consulting', id: 'Konsultasi IT' }, tag: { en: 'A practical roadmap, and a partner for each step of it.', id: 'Peta jalan yang praktis, dan mitra untuk setiap langkahnya.' } },
}

/** Line glyphs, one per discipline. `.d` strokes redraw on hover/focus (see globals.css). */
function Glyph({ k }: { k: string }) {
  const P = (d: string, key?: string) => <path key={key ?? d} d={d} pathLength={1} className="d" />
  let g: React.ReactNode
  switch (k) {
    case 'network':
      g = <>{P('M25.5 15.5L14.5 38.5')}{P('M30.5 15.5L41.5 38.5')}{P('M16 42H40')}<circle cx="28" cy="12" r="4" pathLength={1} className="d" /><circle cx="12" cy="42" r="4" pathLength={1} className="d" /><circle cx="44" cy="42" r="4" pathLength={1} className="d" /></>
      break
    case 'software':
      g = <>{P('M20 18L8 28L20 38')}{P('M36 18L48 28L36 38')}{P('M31 14L25 42')}</>
      break
    case 'website':
      g = <><rect x="7" y="10" width="42" height="36" rx="4" pathLength={1} className="d" />{P('M7 20H49')}{P('M14 28H30')}{P('M14 35H42')}<circle cx="13" cy="15" r="1" /><circle cx="18" cy="15" r="1" /></>
      break
    case 'ai':
      g = <>{P('M28 8C29 20 36 27 48 28C36 29 29 36 28 48C27 36 20 29 8 28C20 27 27 20 28 8Z')}<circle cx="45" cy="11" r="2.5" pathLength={1} className="d" /><circle cx="11" cy="45" r="2" pathLength={1} className="d" /></>
      break
    case 'security':
      g = <>{P('M28 7L46 14V28C46 38 38 46 28 50C18 46 10 38 10 28V14Z')}{P('M20 28L26 34L37 22')}</>
      break
    case 'data':
      g = <><rect x="14" y="32" width="8" height="15" pathLength={1} className="d" /><rect x="25" y="22" width="8" height="25" pathLength={1} className="d" /><rect x="36" y="13" width="8" height="34" pathLength={1} className="d" />{P('M9 51H49')}</>
      break
    case 'cloud':
      g = <>{P('M17 41H40A9 9 0 0 0 41 23A13 13 0 0 0 16 26A8 8 0 0 0 17 41Z')}{P('M28 37V28')}{P('M24 32L28 28L32 32')}</>
      break
    case 'ecommerce':
      g = <><rect x="10" y="18" width="36" height="30" rx="3" pathLength={1} className="d" />{P('M20 18V14A8 8 0 0 1 36 14V18')}{P('M20 30C22 36 34 36 36 30')}</>
      break
    case 'qa':
      g = <><rect x="11" y="8" width="34" height="42" rx="4" pathLength={1} className="d" />{P('M17 20L20 23L25 17')}{P('M29 20H39')}{P('M17 33L20 36L25 30')}{P('M29 33H39')}</>
      break
    case 'osint':
      g = <>{P('M6 28C12 18 20 13 28 13C36 13 44 18 50 28C44 38 36 43 28 43C20 43 12 38 6 28Z')}<circle cx="28" cy="28" r="7" pathLength={1} className="d" />{P('M28 6V11')}{P('M28 45V50')}<circle cx="28" cy="28" r="1.8" /></>
      break
    case 'seo':
      g = <><circle cx="24" cy="24" r="14" pathLength={1} className="d" />{P('M34 34L47 47')}{P('M17 28L22 23L26 26L31 20')}{P('M28 20H31V23')}</>
      break
    default:
      g = <><circle cx="28" cy="28" r="20" pathLength={1} className="d" />{P('M36 20L31 31L20 36L25 25Z')}<circle cx="28" cy="28" r="1.6" /></>
  }
  return (
    <svg viewBox="0 0 56 56" width="56" height="56" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="svc-glyph">
      {g}
    </svg>
  )
}

export function ServicesView() {
  const { t, locale } = useLanguage()
  const s = t.services
  const cats = s.categories as unknown as Record<string, Record<string, Item | string>>
  const L = (x: L) => x[locale]

  const copy = locale === 'id'
    ? {
        lead: 'Dari jaringan hingga AI, satu tim menangani seluruh teknologi bisnis Anda. Pilih bidang yang Anda butuhkan, atau gabungkan beberapa sekaligus.',
        jump: 'Lompat ke layanan',
        details: 'Lihat detail layanan',
        ctaTitle: 'Belum yakin mulai dari mana?',
        ctaText: 'Ceritakan masalahnya. Kami bantu menentukan langkah pertama yang paling masuk akal.',
        cta: 'Mulai percakapan',
      }
    : {
        lead: 'From networks to AI, one team handles the technology behind your business. Pick the discipline you need, or combine several.',
        jump: 'Jump to a service',
        details: 'View service details',
        ctaTitle: 'Not sure where to start?',
        ctaText: 'Describe the problem. We will help you pick the most sensible first step.',
        cta: 'Start a conversation',
      }

  return (
    <PageShell eyebrow={s.eyebrow} title={s.heading} footerLink={{ href: '/archive/', label: t.nav.archive }}>
      <p className="max-w-xl text-lg font-light leading-relaxed sm:text-xl" style={{ color: 'var(--body-text)' }}>{copy.lead}</p>

      <nav aria-label={copy.jump} className="svc-jump mt-8">
        {GROUPS.flatMap(g => g.items).map(k => (
          <a key={k} href={`#svc-${k}`} className="svc-chip">{L(META[k].name)}</a>
        ))}
      </nav>

      <div className="mt-16 space-y-20 lg:mt-24 lg:space-y-28">
        {GROUPS.map(group => (
          <section key={group.key} aria-labelledby={`grp-${group.key}`}>
            <header className="svc-grp">
              <h2 id={`grp-${group.key}`} className="text-[clamp(1.6rem,3.4vw,2.4rem)] font-light tracking-tight">{L(group.name)}</h2>
              <p className="max-w-md text-sm leading-relaxed" style={{ color: 'var(--muted)' }}>{L(group.lead)}</p>
            </header>

            <div>
              {group.items.map(k => {
                const cat = cats[k]
                const items = Object.entries(cat).filter(([key]) => key !== 'name') as Array<[string, Item]>
                return (
                  <article key={k} id={`svc-${k}`} className="svc-row scroll-mt-24">
                    <Link href={`/services/${k}/`} className="svc-head" aria-label={`${L(META[k].name)}: ${copy.details}`}>
                      <Glyph k={k} />
                      <div>
                        <h3 className="text-2xl font-light tracking-tight sm:text-[1.75rem]"><span className="svc-name">{L(META[k].name)}</span></h3>
                        <p className="mt-2 max-w-xs text-sm leading-relaxed" style={{ color: 'var(--muted)' }}>{L(META[k].tag)}</p>
                      </div>
                    </Link>
                    <div>
                      <ul className="svc-list">
                        {items.map(([ik, it]) => (
                          <li key={ik}>
                            <h4 className="text-[1.05rem] font-normal tracking-tight">{it.title}</h4>
                            <p className="mt-1.5 text-sm leading-relaxed" style={{ color: 'var(--muted)' }}>{it.description}</p>
                          </li>
                        ))}
                      </ul>
                      <Link href={`/services/${k}/`} className="svc-more">{copy.details} <ArrowRight size={13} /></Link>
                    </div>
                  </article>
                )
              })}
            </div>
          </section>
        ))}
      </div>

      <aside className="svc-cta mt-24 lg:mt-32">
        <div>
          <h2 className="text-[clamp(1.5rem,3vw,2.1rem)] font-light tracking-tight">{copy.ctaTitle}</h2>
          <p className="mt-3 max-w-md text-sm leading-relaxed" style={{ color: 'var(--muted)' }}>{copy.ctaText}</p>
        </div>
        <Link href="/contact/" className="btn btn-solid shrink-0">{copy.cta} <ArrowRight size={14} /></Link>
      </aside>
    </PageShell>
  )
}
