'use client'

import type { ArticleMeta } from '@/lib/articles'

export const thumbOf = (image: string) => image.replace('/articles/', '/articles/thumbs/')

/** Small preview image for list cards; falls back to the full image if no thumbnail exists yet. */
export function ArtThumb({ a, locale }: { a: ArticleMeta; locale: 'en' | 'id' }) {
  return (
    <img
      src={thumbOf(a.image)}
      alt={a.imageAlt[locale]}
      width={640}
      height={400}
      loading="lazy"
      decoding="async"
      onError={e => { const el = e.currentTarget; if (!el.dataset.fb) { el.dataset.fb = '1'; el.src = a.image } }}
    />
  )
}
