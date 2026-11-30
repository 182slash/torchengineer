'use client'

import { useEffect, useRef, useState } from 'react'

type Step = { title: string; text: string }

/**
 * Animated illustration of how the AI Automation pipeline works (fictional data).
 * Stages: 0 upload · 1 ingest · 2 analyze · 3 draft · 4 review & approve.
 * Reuses the shared `.ivss*` illustration styles plus a few `aia-*` additions.
 */
export function AiAutomationFlow({ steps }: { steps: Step[] }) {
  const [stage, setStage] = useState(0)
  const [paused, setPaused] = useState(false)
  const [tick, setTick] = useState(0)
  const host = useRef<HTMLDivElement>(null)
  const visible = useRef(true)
  const reduce = useRef(false)

  useEffect(() => {
    reduce.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce.current) { setStage(4); return }
    const io = new IntersectionObserver(([e]) => { visible.current = e.isIntersecting })
    if (host.current) io.observe(host.current)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    if (reduce.current || paused) return
    const id = setTimeout(() => {
      if (visible.current) setStage(s => (s + 1) % 5)
      else setTick(n => n + 1)
    }, stage === 4 ? 3600 : 2600)
    return () => clearTimeout(id)
  }, [stage, paused, tick])

  const on = (n: number) => (stage >= n ? 'on' : '')

  const docs = [
    { y: 48, name: 'DOC-A · POLICY.PDF' },
    { y: 104, name: 'DOC-B · FIELD-NOTES.DOCX' },
    { y: 160, name: 'DOC-C · DATA-SHEET.XLSX' },
  ]
  const pills = [
    { y: 50, label: '01 READ' },
    { y: 98, label: '02 CROSS-CHECK' },
    { y: 146, label: '03 ANALYZE' },
  ]
  const blocks = [
    { y: 52, label: '1 SUMMARY', cite: '[A·3]', w: [150, 120] },
    { y: 108, label: '2 FINDINGS', cite: '[B·7] [C·2]', w: [150, 132] },
    { y: 164, label: '3 CONCLUSION', cite: '[A·9]', w: [140, 96] },
  ]
  const rows = [
    { y: 272, n: 1, t: '10:42:07   DOC-A/B/C   INGESTED · 12 CHUNKS INDEXED' },
    { y: 294, n: 2, t: '10:42:12   AGENT       ANALYZED · 3 SECTIONS GROUNDED' },
    { y: 316, n: 3, t: '10:42:19   REPORT      DRAFTED · 5 CITATIONS LINKED' },
    { y: 338, n: 4, t: '10:42:20   REPORT      DRAFT READY · AWAITING REVIEWER' },
  ]

  return (
    <div ref={host} className="ivss aia">
      <div className="ivss-scroll">
        <svg viewBox="0 0 640 380" role="img" aria-label="AI Automation pipeline animation" className="w-full">
          {/* ── reference documents ── */}
          <rect x="16" y="16" width="200" height="200" rx="10" className="ivss-panel" />
          <text x="28" y="36" className="ivss-t">REFERENCE DOCS</text>
          <g className={`g ${on(1)}`}><text x="204" y="36" textAnchor="end" className="ivss-tag">12 CHUNKS</text></g>
          {docs.map((d, i) => (
            <g key={d.name} className={`aia-doc ${stage === 0 ? 'run' : ''}`} style={{ animationDelay: `${i * 260}ms` }}>
              <rect x="28" y={d.y} width="176" height="44" rx="6" className="aia-card" />
              <text x="38" y={d.y + 15} className="ivss-t" style={{ fontSize: '8px' }}>{d.name}</text>
              {[0, 1].map(j => (
                <rect
                  key={j} x="38" y={d.y + 22 + j * 9} width={j ? 90 : 140} height="4" rx="2"
                  className={`aia-dl ${stage === 1 ? 'hl' : ''}`}
                  style={{ animationDelay: `${(i * 2 + j) * 260}ms` }}
                />
              ))}
            </g>
          ))}

          {/* ── retrieval links (docs → agent) ── */}
          <g className="ivss-wire">
            {[70, 126, 182].map(y => (
              <g key={y}>
                <path d={`M216 ${y} H240`} className={`g ${on(1)}`} />
                <path d={`M216 ${y} H240`} className={`flow g ${stage === 2 ? 'on' : ''}`} />
              </g>
            ))}
            <path d="M410 116 H434" className={`g ${on(2)}`} />
            <path d="M410 116 H434" className={`flow g ${stage === 3 ? 'on' : ''}`} />
            <path d="M529 216 V240" className={`flow g ${on(4)}`} />
          </g>

          {/* ── AI agent ── */}
          <g className={`g ${on(1)}`}>
            <rect x="240" y="16" width="170" height="200" rx="10" className="ivss-panel" />
            <text x="252" y="36" className="ivss-t">AI AGENT</text>
            <circle cx="392" cy="32" r="6" className={`aia-spin ${stage === 1 || stage === 2 ? 'run' : ''}`} />
          </g>
          {pills.map((p, i) => (
            <g key={p.label} className={`ivss-mod g ${on(2)}`}>
              <rect x="252" y={p.y} width="146" height="38" rx="8" className="ivss-panel" />
              <text x="262" y={p.y + 16} className="ivss-t">{p.label}</text>
              <text x="388" y={p.y + 16} textAnchor="end" className="ivss-tag">{stage >= 2 ? '✓' : ''}</text>
              <rect x="262" y={p.y + 25} width="126" height="3" className="ivss-track-bg" />
              <rect
                x="262" y={p.y + 25} width="126" height="3" className="ivss-fill"
                style={{ transform: `scaleX(${stage >= 2 ? 1 : 0})`, transitionDelay: `${i * 550}ms` }}
              />
            </g>
          ))}

          {/* ── draft report ── */}
          <g className={`g ${on(3)}`}>
            <rect x="434" y="16" width="190" height="200" rx="10" className="ivss-panel" />
            <text x="446" y="36" className="ivss-t">DRAFT REPORT</text>
          </g>
          {blocks.map((b, i) => (
            <g key={b.label}>
              <g className={`g ${on(3)}`}>
                <text x="446" y={b.y + 8} className="ivss-tag" style={{ fontSize: '8px' }}>{b.label}</text>
                <text x="612" y={b.y + 8} textAnchor="end" className="ivss-t" style={{ fontSize: '7.5px' }}>{stage >= 3 ? b.cite : ''}</text>
              </g>
              {b.w.map((w, j) => (
                <rect
                  key={j} x="446" y={b.y + 16 + j * 10} width={w} height="4" rx="2" className="aia-ln"
                  style={{ transform: `scaleX(${stage >= 3 ? 1 : 0})`, transitionDelay: `${(i * 2 + j) * 180}ms` }}
                />
              ))}
            </g>
          ))}

          {/* ── review console ── */}
          <rect x="16" y="240" width="608" height="124" rx="10" className="ivss-panel" />
          <text x="28" y="260" className="ivss-t">REVIEW &amp; APPROVAL</text>
          <g className={`g ${on(4)}`}>
            <rect x="500" y="248" width="112" height="18" rx="9" className="ivss-chip" />
            <text x="556" y="260" textAnchor="middle" className="ivss-chip-t">HUMAN REVIEW</text>
          </g>
          {rows.map(r => (
            <g key={r.n} className={`g ${on(r.n)}`}>
              <rect x="28" y={r.y} width="584" height="18" rx="4" className={r.n === 4 ? `ivss-alert ${stage === 4 ? 'pulse' : ''}` : 'ivss-row'} />
              <text x="40" y={r.y + 12.5} className={r.n === 4 ? 'ivss-alert-t' : 'ivss-t'}>{r.t}</text>
            </g>
          ))}
        </svg>
      </div>

      <ol className="ivss-steps">
        {steps.map((s, i) => (
          <li key={s.title}>
            <button type="button" className={stage === i ? 'on' : ''} onClick={() => { setStage(i); setPaused(true) }} aria-current={stage === i}>
              <span>{String(i + 1).padStart(2, '0')}</span>
              <b>{s.title}</b>
              <em>{s.text}</em>
            </button>
          </li>
        ))}
      </ol>
      {paused && (
        <button type="button" className="t-eyebrow mt-4 hover:text-white" onClick={() => setPaused(false)}>▶ auto-play</button>
      )}
    </div>
  )
}
