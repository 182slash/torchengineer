'use client'

import { forwardRef, type ComponentProps } from 'react'
import NextLink from 'next/link'
import { isCrossZone } from '@/lib/zones'

/** Drop-in replacement for next/link. Same-zone links stay client-side; links into the other zone are plain <a> (no prefetch, no 404 in the console). */
export const ZoneLink = forwardRef<HTMLAnchorElement, ComponentProps<typeof NextLink>>(function ZoneLink(props, ref) {
  const { href, prefetch, replace, scroll, shallow, passHref, legacyBehavior, locale, ...rest } = props as ComponentProps<typeof NextLink> & { shallow?: boolean }
  const h = typeof href === 'string' ? href : href.pathname ?? ''
  if (isCrossZone(h)) {
    const url = typeof href === 'string' ? href : `${href.pathname ?? ''}${href.search ?? ''}${href.hash ?? ''}`
    return <a ref={ref} href={url} {...rest} />
  }
  return <NextLink ref={ref} href={href} prefetch={prefetch} replace={replace} scroll={scroll} passHref={passHref} legacyBehavior={legacyBehavior} locale={locale} {...rest} />
})
export default ZoneLink
