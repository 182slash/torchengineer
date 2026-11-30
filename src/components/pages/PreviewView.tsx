'use client'

import { NotFoundView, ErrorView, LoadingView, GlobalErrorView } from './StatusViews'

export type PreviewState = '404' | 'error' | 'loading' | 'crash'

/** Hidden preview of the status pages, so they can be checked on the live site. */
export function PreviewView({ state }: { state: PreviewState }) {
  const fake = Object.assign(new Error('Preview only'), { digest: 'PREVIEW' })
  const reload = () => window.location.reload()
  if (state === '404') return <NotFoundView />
  if (state === 'error') return <ErrorView error={fake} reset={reload} />
  if (state === 'crash') return <GlobalErrorView error={fake} reset={reload} />
  return <LoadingView />
}
