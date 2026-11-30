'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import s from '@/components/pages/portfolio.module.css'

export type GalleryShot = { src: string; caption: string }

/** Screenshot gallery: one large image, the rest as thumbnails; click opens a full-screen viewer (arrows / Esc / swipe-free). */
export function ShotGallery({ shots, label }: { shots: GalleryShot[]; label: string }) {
  const [open, setOpen] = useState<number | null>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const go = useCallback((d: number) => setOpen(i => (i === null ? i : (i + d + shots.length) % shots.length)), [shots.length])

  useEffect(() => {
    if (open === null) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(null)
      else if (e.key === 'ArrowRight') go(1)
      else if (e.key === 'ArrowLeft') go(-1)
    }
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus()
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev }
  }, [open, go])

  if (!shots.length) return null
  const [first, ...rest] = shots
  return (
    <div>
      <button type="button" className={s.hero} onClick={() => setOpen(0)} aria-label={`${label}: ${first.caption}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={first.src} alt={first.caption} loading="eager" />
      </button>
      <p className={s.cap}>{first.caption}</p>
      {rest.length > 0 && (
        <div className={s.shots}>
          {rest.map((x, i) => (
            <div key={x.src}>
              <button type="button" className={s.shot} style={{ width: '100%' }} onClick={() => setOpen(i + 1)} aria-label={`${label}: ${x.caption}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={x.src} alt={x.caption} loading="lazy" />
              </button>
              <p className={s.cap}>{x.caption}</p>
            </div>
          ))}
        </div>
      )}

      {/* portal: the page content is inside an animated (transformed) wrapper, which would turn position:fixed into position:absolute */}
      {open !== null && createPortal(
        <div className={s.lb} role="dialog" aria-modal="true" aria-label={label} onClick={() => setOpen(null)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={shots[open].src} alt={shots[open].caption} onClick={e => e.stopPropagation()} />
          <p onClick={e => e.stopPropagation()}>{shots[open].caption} · {open + 1} / {shots.length}</p>
          <button ref={closeRef} type="button" className={`${s.lbBtn} ${s.lbClose}`} onClick={e => { e.stopPropagation(); setOpen(null) }} aria-label="Close"><X size={18} /></button>
          {shots.length > 1 && (
            <>
              <button type="button" className={`${s.lbBtn} ${s.lbPrev}`} onClick={e => { e.stopPropagation(); go(-1) }} aria-label="Previous"><ChevronLeft size={20} /></button>
              <button type="button" className={`${s.lbBtn} ${s.lbNext}`} onClick={e => { e.stopPropagation(); go(1) }} aria-label="Next"><ChevronRight size={20} /></button>
            </>
          )}
        </div>,
        document.body,
      )}
    </div>
  )
}
