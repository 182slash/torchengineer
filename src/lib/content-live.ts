'use client'
// Run-time refresh of data that lives in torch-content. The server HTML is built from a snapshot committed in this repo
// (src/data/*.snapshot.json, refreshed with `npm run sync:content`); once the page is open, the live file from torch-content
// replaces it, so a new article / project / product shows up here without a deploy of torch-main.
// If the fetch fails (offline, torch-content down) the snapshot simply stays.
import { useEffect, useState } from 'react'
import type { ContentMeta, ContentNames } from '@/lib/content-types'

const NAMES_URL = '/zone-content/content-names.json'
const META_URL = '/zone-content/content-meta.json'

const strs = (o: unknown, keys: string[]) => !!o && typeof o === 'object' && keys.every(k => typeof (o as Record<string, unknown>)[k] === 'string')
const arr = (a: unknown, keys: string[]) => Array.isArray(a) && a.every(x => strs(x, keys))

function useLive<T>(url: string, initial: T, valid: (j: unknown) => boolean): T {
  const [data, setData] = useState<T>(initial)
  useEffect(() => {
    let on = true
    fetch(url).then(r => (r.ok ? r.json() : null)).then(j => { if (on && j && valid(j)) setData(j as T) }).catch(() => { /* keep the snapshot */ })
    return () => { on = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url])
  return data
}

export const useContentNames = (initial: ContentNames) =>
  useLive<ContentNames>(NAMES_URL, initial, (j: any) => arr(j?.projects, ['slug', 'name', 'en', 'id']) && arr(j?.articles, ['slug', 'name']))

export const useContentMeta = (initial: ContentMeta) =>
  useLive<ContentMeta>(META_URL, initial, (j: any) =>
    Array.isArray(j?.articles) && Array.isArray(j?.projects) && arr(j?.hardware, ['slug', 'model']) &&
    j.articles.every((a: any) => strs(a, ['slug']) && strs(a?.en, ['title']) && strs(a?.id, ['title'])) &&
    j.projects.every((p: any) => strs(p, ['slug', 'name'])))
