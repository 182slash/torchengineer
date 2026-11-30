'use client'

import { useEffect, useRef, useState } from 'react'
import type { SceneProps } from './mechanism/shared'
import { NetworkArt } from './service-art/NetworkArt'
import { SecurityArt } from './service-art/SecurityArt'
import { SoftwareArt } from './service-art/SoftwareArt'
import { WebsiteArt } from './service-art/WebsiteArt'
import { AiArt } from './service-art/AiArt'
import { DataArt } from './service-art/DataArt'
import { OsintArt } from './service-art/OsintArt'
import { CloudArt } from './service-art/CloudArt'
import { EcommerceArt } from './service-art/EcommerceArt'
import { QaArt } from './service-art/QaArt'
import { SeoArt } from './service-art/SeoArt'
import { ConsultingArt } from './service-art/ConsultingArt'

type Step = { title: string; text: string }
type Locale = 'en' | 'id'

const SCENES: Record<string, (p: SceneProps) => JSX.Element> = {
  network: NetworkArt, security: SecurityArt, software: SoftwareArt, website: WebsiteArt, ai: AiArt, data: DataArt,
  osint: OsintArt, cloud: CloudArt, ecommerce: EcommerceArt, qa: QaArt, seo: SeoArt, consulting: ConsultingArt,
}

/**
 * Looping, interactive illustration for one service. It reuses the archive's "mechanism" frame:
 * five stages that auto-play (and pause when off-screen), a selectable step list, reduced-motion support.
 * The five stages are the five steps of the service's own process, so the picture and the text tell the same story.
 */
export function ServiceArt({ slug, name, steps, locale }: { slug: string; name: string; steps: Step[]; locale: Locale }) {
  const [stage, setStage] = useState(0)
  const [paused, setPaused] = useState(false)
  const [tick, setTick] = useState(0)
  const [reduce, setReduce] = useState(false)
  const host = useRef<HTMLDivElement>(null)
  const visible = useRef(true)

  useEffect(() => {
    const r = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    setReduce(r)
    if (r) { setStage(4); return }
    const io = new IntersectionObserver(([entry]) => { visible.current = entry.isIntersecting })
    if (host.current) io.observe(host.current)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    if (reduce || paused) return
    const id = window.setTimeout(() => {
      if (visible.current) setStage(s => (s + 1) % 5)
      else setTick(n => n + 1)
    }, stage === 4 ? 3400 : 2600)
    return () => window.clearTimeout(id)
  }, [stage, paused, tick, reduce])

  const Scene = SCENES[slug]
  if (!Scene) return null
  const id = locale === 'id'
  return (
    <div ref={host} className="ivss mechanism sv-art">
      <div className="mx-head">
        <span>{name.toUpperCase()} / {id ? 'CARA KERJA' : 'HOW IT WORKS'}</span>
        <span>{id ? 'ILUSTRASI · DATA SIMULASI' : 'ILLUSTRATION · SIMULATED DATA'}</span>
      </div>
      <div className="ivss-scroll">
        <svg viewBox="0 0 640 366" role="img" aria-label={`${name} — ${steps[stage]?.title ?? ''}`} className="mx w-full">
          <Scene stage={stage} locale={locale} reduce={reduce} />
        </svg>
      </div>

      <ol className="ivss-steps">
        {steps.map((step, i) => (
          <li key={step.title}>
            <button type="button" className={stage === i ? 'on' : ''} onClick={() => { setStage(i); setPaused(true) }} aria-current={stage === i ? 'step' : undefined}>
              <span>{String(i + 1).padStart(2, '0')}</span>
              <b>{step.title}</b>
              <em>{step.text}</em>
            </button>
          </li>
        ))}
      </ol>
      {paused && <button type="button" className="t-eyebrow mt-4 hover:text-white" onClick={() => setPaused(false)}>{id ? '▶ putar otomatis' : '▶ auto-play'}</button>}
    </div>
  )
}
