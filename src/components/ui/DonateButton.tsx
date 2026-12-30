'use client'

import { useEffect, useState } from 'react'
import { useLanguage } from '@/lib/i18n/LanguageContext'

export const DONATE_URL = 'https://sociabuzz.com/torchengineer/tribe'

/** Floating donate button on articles, NanoLab tools and games (PageShell `donate`). Desktop: above WhatsApp, same size. Mobile: top-right under the header.
 *  Styles: globals.css "Floating donate button". */
export function DonateButton() {
  const { locale } = useLanguage()
  const id = locale === 'id'
  // desktop: same width as the WhatsApp button below it (its width depends on the language and font, so measure it)
  const [width, setWidth] = useState(0)
  useEffect(() => {
    const wa = document.querySelector<HTMLElement>('.wa-fab')
    if (!wa) return
    const ro = new ResizeObserver(() => setWidth(wa.offsetWidth))
    ro.observe(wa)
    return () => ro.disconnect()
  }, [])
  return (
    <a href={DONATE_URL} target="_blank" rel="noopener noreferrer" className="dn-fab" onPointerMove={e => {
      // hover outline: the light sits where the cursor is
      const r = e.currentTarget.getBoundingClientRect()
      e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`)
      e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`)
    }} style={width ? ({ '--wa-w': `${width}px` } as React.CSSProperties) : undefined} aria-label={id ? 'Dukung penulis: donasi untuk Torch' : 'Support the author: donate to Torch'}>
      <span className="dn-body">
        <span className="dn-core">
          {/* head in profile with a lit idea bulb inside */}
          <svg className="dn-mind" width="25" height="27" viewBox="145 90 437 528" aria-hidden="true">
            <path fill="#d4d7dc" d="M385 100C492 100 572 185 572 290C572 345 560 378 535 412C518 436 510 455 512 478C516 525 528 565 540 596Q545 608 532 608H338Q326 608 324 596C320 575 314 555 302 545C290 536 270 536 245 539C215 542 200 532 201 515L204 488C204 480 195 478 196 468L198 455C192 450 188 443 189 437C189 430 193 425 196 418C198 408 190 405 178 403C160 400 152 392 156 380C164 362 182 345 195 328C204 316 207 308 205 298C203 285 203 268 204 252C212 166 290 100 385 100Z" />
            <g transform="translate(115 65) scale(10)">
            <g className="dn-rays" stroke="#15171a" strokeWidth="2" strokeLinecap="round">
              <path d="M27 8.500v3M18.500 12l2.200 2.200M35.500 12l-2.200 2.200M15.500 20.500h3M35.500 20.500h3" />
            </g>
            <path className="dn-bulb" stroke="#15171a" strokeWidth="2" strokeLinejoin="round" d="M27 14.500a6.500 6.500 0 0 0-3.500 12c.6.5 1 1.200 1 2v1h5v-1c0-.8.4-1.500 1-2a6.500 6.500 0 0 0-3.500-12Z" />
            <path fill="none" stroke="#15171a" strokeWidth="2" strokeLinecap="round" d="M24.800 32.500h4.400M25.800 35.500h2.400" />
            </g>
          </svg>
        </span>
        <span className="dn-label">{id ? 'Dukung penulis' : 'Support the author'}</span>
      </span>
    </a>
  )
}
