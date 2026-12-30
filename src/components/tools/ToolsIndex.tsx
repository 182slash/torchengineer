'use client'

import Link from 'next/link'
import { PageShell } from '@/components/ui/PageShell'
import { TOOLS, type ToolSlug } from '@/lib/tools'
import { ToolArt } from '@/components/tools/ToolArt'
import { useLanguage } from '@/lib/i18n/LanguageContext'

/**
 * /tools/: the free-tools atlas. A compact grid of uniform cards; every tool has its own illustration (ToolArt.tsx) showing what it does.
 * At rest the illustration is still; on hover / focus the card inverts (black <-> white) and the illustration plays. No other effects.
 * The grid fills as many columns as fit, so new tools just add cards. Styles: .ti-* / .ta-* in globals.css.
 */
const TAG: Record<ToolSlug, { en: string; id: string }> = {
  hash: { en: 'Security', id: 'Keamanan' }, qr: { en: 'Create', id: 'Buat' }, subnet: { en: 'Network', id: 'Jaringan' },
  favicon: { en: 'Design', id: 'Desain' }, 'docx-to-pdf': { en: 'Documents', id: 'Dokumen' }, 'pdf-to-word': { en: 'Documents', id: 'Dokumen' },
  'image-converter': { en: 'Images', id: 'Gambar' }, watermark: { en: 'Documents', id: 'Dokumen' }, 'compress-pdf': { en: 'Documents', id: 'Dokumen' }, dice: { en: 'Random', id: 'Acak' },
}

export function ToolsIndex() {
  const { locale } = useLanguage()
  const id = locale === 'id'

  const stats: [string, string][] = [
    [String(TOOLS.length).padStart(2, '0'), id ? 'alat' : 'tools'],
    ['00', id ? 'unggahan' : 'uploads'],
    ['00', id ? 'akun' : 'accounts'],
    ['100%', id ? 'di browser' : 'in your browser'],
  ]

  return (
    <PageShell donate compact wide backdrop={<div className="ti-bg" aria-hidden="true" />} eyebrow={id ? 'NanoLab · Alat gratis' : 'NanoLab · Free tools'} title={id ? 'Utilitas web gratis.' : 'Free web utilities.'}>
      <div className="ti">
        <p className="max-w-2xl text-[1.05rem] leading-[1.7]" style={{ color: 'var(--body-text)' }}>
          {id ? 'Alat bantu gratis untuk siapa saja. Semuanya berjalan di browser Anda: tidak perlu akun, dan tidak ada data yang diunggah.' : 'Handy tools, free for everyone. Everything runs in your browser: no account, and nothing you enter is uploaded.'}
        </p>
        <dl className="ti-stats">
          {stats.map(([n, l]) => (
            <div key={l}><dt>{n}</dt><dd>{l}</dd></div>
          ))}
        </dl>

        <ul className="ti-grid">
          {TOOLS.map(({ slug, path, Icon, ...r }, i) => (
            <li key={slug} className="ti-c rise" style={{ animationDelay: `${0.1 + i * 0.05}s` }}>
              <Link href={path} className="ti-card" aria-label={r[locale].name}>
                <div className="ti-art">
                  <span className="ti-no" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                  <span className="ti-tag" aria-hidden="true">{TAG[slug][locale]}</span>
                  <div className="ti-art-in"><ToolArt slug={slug} /></div>
                </div>
                <div className="ti-body">
                  <span className="ti-name"><Icon size={17} strokeWidth={1.4} aria-hidden="true" />{r[locale].name}<span className="ti-arrow" aria-hidden="true">&gt;</span></span>
                  <span className="ti-desc">{r[locale].desc}</span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </PageShell>
  )
}
