'use client'

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'

const NAME = 'torch-search'
type HighlightApi = { highlights: { set(n: string, h: unknown): void; delete(n: string): void } }

/**
 * After the search bar sends you to a page (…/?q=term), scroll to the first place the keyword appears and
 * highlight every occurrence. Uses the CSS Custom Highlight API, so the page DOM is never modified.
 */
export function SearchHighlight() {
  const path = usePathname()

  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get('q')?.trim()
    const css = (window as unknown as { CSS?: Partial<HighlightApi> }).CSS
    const H = (window as unknown as { Highlight?: new (...r: Range[]) => unknown }).Highlight
    css?.highlights?.delete(NAME)
    if (!q) return
    const terms = q.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').split(/\s+/).filter(Boolean)
    if (!terms.length) return

    let tries = 0
    let timer = 0
    let first: Range | null = null
    const run = () => {
      const root = document.querySelector('main') ?? document.body
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
        acceptNode: n => {
          const el = n.parentElement
          if (!el || el.closest('script,style,noscript,[role="search"],[aria-hidden="true"]')) return NodeFilter.FILTER_REJECT
          return n.nodeValue && n.nodeValue.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT
        },
      })
      const ranges: Range[] = []
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        const text = n.nodeValue as string
        // NFD can change length; only index when lengths match so offsets stay valid
        const folded = text.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
        if (folded.length !== text.length) continue
        for (const t of terms) {
          let i = folded.indexOf(t)
          while (i >= 0) {
            const r = document.createRange()
            r.setStart(n, i); r.setEnd(n, i + t.length)
            ranges.push(r)
            i = folded.indexOf(t, i + t.length)
          }
        }
      }
      if (ranges.length) {
        first = ranges[0]
        if (css?.highlights && H) css.highlights.set(NAME, new H(...ranges))
        const el = first.startContainer.parentElement
        el?.scrollIntoView({ behavior: 'smooth', block: 'center' })
        return
      }
      if (++tries < 8) timer = window.setTimeout(run, 180 * tries)   // page content may still be rendering
    }
    timer = window.setTimeout(run, 120)
    const clear = () => css?.highlights?.delete(NAME)
    const off = window.setTimeout(clear, 12000)
    window.addEventListener('pointerdown', clear, { once: true })
    return () => { window.clearTimeout(timer); window.clearTimeout(off); window.removeEventListener('pointerdown', clear); clear() }
  }, [path])

  return null
}
