import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { PreviewView, type PreviewState } from '@/components/pages/PreviewView'

const STATES: PreviewState[] = ['404', 'error', 'loading', 'crash']

// Hidden test pages (not linked anywhere, not in the sitemap, not indexed).
export const metadata: Metadata = { title: 'Preview', robots: { index: false, follow: false } }
export const dynamicParams = false
export function generateStaticParams() { return STATES.map(state => ({ state })) }

export default function Page({ params }: { params: { state: string } }) {
  if (!STATES.includes(params.state as PreviewState)) notFound()
  return <PreviewView state={params.state as PreviewState} />
}
