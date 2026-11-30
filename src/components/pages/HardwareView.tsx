'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { PageShell } from '@/components/ui/PageShell'
import { HwImage } from '@/components/ui/HwImage'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { CATEGORIES, PRODUCTS, activeCategories, thumbImage, type CategoryKey } from '@/lib/hardware'

export function HardwareView() {
  const { t, locale } = useLanguage()
  const h = t.hardware
  const [cat, setCat] = useState<CategoryKey | 'all'>('all')
  const cats = activeCategories()
  const list = cat === 'all' ? PRODUCTS : PRODUCTS.filter(p => p.category === cat)

  return (
    <PageShell eyebrow={h.eyebrow} title={h.title}>
      <p className="max-w-2xl text-[1.05rem] leading-[1.8]" style={{ color: 'var(--body-text)' }}>{h.intro}</p>

      {cats.length > 1 && (
        <div className="mt-10 flex flex-wrap gap-2" role="group" aria-label={h.filter}>
          <button type="button" className={`chip chip-btn ${cat === 'all' ? 'on' : ''}`} aria-pressed={cat === 'all'} onClick={() => setCat('all')}>{h.all}</button>
          {cats.map(c => (
            <button key={c} type="button" className={`chip chip-btn ${cat === c ? 'on' : ''}`} aria-pressed={cat === c} onClick={() => setCat(c)}>{CATEGORIES[c][locale]}</button>
          ))}
        </div>
      )}

      <p className="t-eyebrow mt-10">{String(list.length).padStart(2, '0')} {h.count}</p>
      <ul className="hw-grid m-0 mt-4 list-none p-0">
        {list.map((p, i) => {
          const img = thumbImage(p.slug)
          return (
            <li key={p.slug}>
              <Link href={`/hardware/${p.slug}/`} className="hw-card group">
                <div className="hw-card-media">
                  <HwImage src={img?.src} alt={`${p.model}, ${p.name[locale]}`} label={h.noPhoto} />
                  <span className="hw-tag t-eyebrow">{String(i + 1).padStart(2, '0')}</span>
                  <span className="hw-tag r t-eyebrow">{CATEGORIES[p.category][locale]}</span>
                </div>
                <div className="hw-card-body">
                  <div className="flex items-start justify-between gap-3">
                    <span className="hw-model">{p.model}</span>
                    <ArrowUpRight size={18} className="hw-arr" />
                  </div>
                  <p className="mt-1 text-sm" style={{ color: 'var(--faint)' }}>{p.name[locale]}</p>
                  <dl className="hw-mini">
                    {p.stats.slice(0, 3).map(s => (
                      <div key={s.label.en}><dt className="t-eyebrow">{s.label[locale]}</dt><dd>{s.value}</dd></div>
                    ))}
                  </dl>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {p.interfaces.slice(0, 5).map(s => <span key={s} className="chip">{s}</span>)}
                  </div>
                </div>
              </Link>
            </li>
          )
        })}
      </ul>
    </PageShell>
  )
}
