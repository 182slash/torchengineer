'use client'

import { useEffect, useRef, useState } from 'react'
import { Blocks, Boxes, BrainCircuit, Cpu, Database, FileCheck2, Globe, Layers, Router, Server, Wrench, Code2, ListChecks, type LucideIcon } from 'lucide-react'
import { BRAND_PATHS } from '@/lib/tech-icons'
import { LAYER_META, SERVICE_TECH, type LayerKey } from '@/lib/service-tech'

type Step = { title: string; text: string }
type Locale = 'en' | 'id'

const LAYER_ICON: Record<LayerKey, LucideIcon> = {
  lang: Code2, fw: Blocks, platform: Globe, software: Wrench, data: Database, infra: Server, hw: Router, std: FileCheck2, method: ListChecks, ai: BrainCircuit,
}

function Mark({ name, layer }: { name: string; layer: LayerKey }) {
  const path = BRAND_PATHS[name.replace(/ /g, '')] ?? BRAND_PATHS[name]
  if (path) return <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true" className="shrink-0"><path d={path} /></svg>
  const Icon = LAYER_ICON[layer] ?? Boxes
  return <Icon size={15} strokeWidth={1.5} aria-hidden="true" className="shrink-0 opacity-70" />
}

/**
 * Technology map for one service: layers from what people touch (top) to what it runs on (bottom), each listing the
 * frameworks, platforms, software, hardware and standards we use there. Layers highlight in turn (pauses off-screen
 * or on hover/click); the selected layer's role is explained underneath. Below it the service's five steps.
 */
export function ServiceTechMap({ slug, name, steps, locale }: { slug: string; name: string; steps: Step[]; locale: Locale }) {
  const layers = SERVICE_TECH[slug]
  const [sel, setSel] = useState(0)
  const [pinned, setPinned] = useState(false)
  const [seen, setSeen] = useState(false)
  const [reduce, setReduce] = useState(false)
  const host = useRef<HTMLDivElement>(null)
  const visible = useRef(false)
  const id = locale === 'id'

  useEffect(() => {
    setReduce(window.matchMedia('(prefers-reduced-motion: reduce)').matches)
    const io = new IntersectionObserver(([e]) => { visible.current = e.isIntersecting; if (e.isIntersecting) setSeen(true) }, { threshold: 0.2 })
    if (host.current) io.observe(host.current)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    if (!layers || reduce || pinned) return
    const t = window.setInterval(() => { if (visible.current) setSel(s => (s + 1) % layers.length) }, 3200)
    return () => window.clearInterval(t)
  }, [layers, reduce, pinned])

  if (!layers) return null
  const cur = layers[sel]
  const meta = LAYER_META[cur.key]
  const total = layers.reduce((n, l) => n + l.items.length, 0)

  return (
    <div ref={host} className="ivss sv-art tm">
      <div className="mx-head">
        <span>{name.toUpperCase()} / {id ? 'PETA TEKNOLOGI' : 'TECHNOLOGY MAP'}</span>
        <span>{layers.length} {id ? 'LAPISAN' : 'LAYERS'} · {total} {id ? 'ALAT' : 'TOOLS'}</span>
      </div>

      <ol className="tm-stack" onMouseLeave={() => setPinned(false)}>
        {layers.map((l, i) => {
          const m = LAYER_META[l.key]
          const Icon = LAYER_ICON[l.key]
          return (
            <li key={l.key + i} className={`tm-layer ${sel === i ? 'on' : ''} ${seen ? 'seen' : ''}`} style={{ '--d': `${i * 90}ms` } as React.CSSProperties}
              onMouseEnter={() => { setSel(i); setPinned(true) }} onClick={() => { setSel(i); setPinned(true) }}>
              <div className="tm-label"><Icon size={15} strokeWidth={1.5} aria-hidden="true" /><span>{id ? m.id : m.en}</span></div>
              <ul className="tm-chips">
                {l.items.map(t => <li key={t}><Mark name={t} layer={l.key} />{t}</li>)}
              </ul>
            </li>
          )
        })}
      </ol>

      <p className="tm-role" aria-live="polite" key={sel}>
        <Layers size={14} strokeWidth={1.5} aria-hidden="true" />
        <b>{id ? meta.id : meta.en}.</b> {id ? meta.idRole : meta.enRole}
      </p>

      <p className="t-eyebrow mt-8">{id ? 'Cara kerja' : 'How it works'}</p>
      <ol className="tm-steps">
        {steps.map((s, i) => (
          <li key={s.title}><span>{String(i + 1).padStart(2, '0')}</span><b>{s.title}</b><em>{s.text}</em></li>
        ))}
      </ol>
    </div>
  )
}
