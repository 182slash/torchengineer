'use client'

import { useEffect, useRef, useState } from 'react'

/** Product photo on a light "plate". Falls back to a placeholder if the file is missing. */
export function HwImage({ src, alt, label, className = '', eager }: { src?: string; alt: string; label: string; className?: string; eager?: boolean }) {
  const ref = useRef<HTMLImageElement>(null)
  const [bad, setBad] = useState(!src)

  useEffect(() => {
    setBad(!src)
    const img = ref.current
    // an image that already failed before hydration never fires onError
    if (img && img.complete && img.naturalWidth === 0) setBad(true)
  }, [src])

  return (
    <div className={`hw-stage ${className}`}>
      {bad || !src ? (
        <span className="hw-ph t-eyebrow">{label}</span>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img ref={ref} src={src} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" onError={() => setBad(true)} />
      )}
    </div>
  )
}
