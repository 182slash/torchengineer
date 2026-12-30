'use client'

import { useLanguage } from '@/lib/i18n/LanguageContext'

export const DONATE_URL = 'https://sociabuzz.com/torchengineer/tribe'

/** Floating donate button on articles, NanoLab tools and games (PageShell `donate`). Bottom-left; WhatsApp owns bottom-right.
 *  Styles: globals.css "Floating donate button". */
export function DonateButton() {
  const { locale } = useLanguage()
  const id = locale === 'id'
  return (
    <a href={DONATE_URL} target="_blank" rel="noopener noreferrer" className="dn-fab" aria-label={id ? 'Dukung penulis: donasi untuk Torch' : 'Support the author: donate to Torch'}>
      <span className="dn-body">
        <span className="dn-core">
          <i className="dn-ping" aria-hidden="true" />
          <svg className="dn-coin" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M17 6.8C15.9 5.4 14.2 4.8 12 4.8c-3 0-5 1.4-5 3.6 0 2.4 2.4 3 5 3.600s5 1.4 5 3.700c0 2.200-2 3.500-5 3.500-2.300 0-4.200-.8-5.300-2.300" />
            <path d="M10 1.8v20.4M14 1.8v20.4" strokeWidth="1.5" />
          </svg>
        </span>
        <span className="dn-label">{id ? 'Dukung penulis' : 'Support the author'}</span>
      </span>
    </a>
  )
}
