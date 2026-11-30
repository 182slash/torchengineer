'use client'

import { useEffect, useRef, useState } from 'react'

type Step = { title: string; text: string }

/**
 * Animated illustration of how the IVSS pipeline works (fictional data).
 * Stages: 0 capture · 1 detect · 2 analyze · 3 assess · 4 alert & review.
 */
export function IvssFlow({ steps }: { steps: Step[] }) {
  const [stage, setStage] = useState(0)
  const [paused, setPaused] = useState(false)
  const [tick, setTick] = useState(0) // re-arms the timer while off-screen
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
      else setTick(n => n + 1) // hold while off-screen
    }, stage === 4 ? 3600 : 2400)
    return () => clearTimeout(id)
  }, [stage, paused, tick])

  const on = (n: number) => (stage >= n ? 'on' : '')
  const segs = Array.from({ length: 10 }, (_, i) => i)

  return (
    <div ref={host} className="ivss">
      <div className="ivss-scroll">
      <svg viewBox="0 0 640 380" role="img" aria-label="IVSS pipeline animation" className="w-full">
        <defs><clipPath id="ivss-clip"><rect x="16" y="16" width="330" height="200" rx="10" /></clipPath></defs>

        {/* ── camera feed ── */}
        <rect x="16" y="16" width="330" height="200" rx="10" className="ivss-panel" />
        <g clipPath="url(#ivss-clip)">
          <g className="ivss-floor">
            <path d="M16 150 H346 M16 172 H346 M16 200 H346" />
            <path d="M181 126 L60 216 M181 126 L130 216 M181 126 L232 216 M181 126 L302 216" />
          </g>
          <rect x="16" y="16" width="330" height="2" className={`ivss-scan ${stage === 0 ? 'run' : ''}`} />

          <g className="ivss-walk">
            {/* subject */}
            <circle cx="0" cy="118" r="13" className="ivss-body" />
            <path d="M-28 216 L-26 160 Q-24 146 0 146 Q24 146 26 160 L28 216 Z" className="ivss-body" />
            {/* tracking boxes */}
            <g className={`g ${on(1)}`}>
              <rect x="-36" y="92" width="72" height="124" className="ivss-track" />
              <path className="ivss-corner" d="M-24 108 v-12 h12 M24 108 v-12 h-12 M-24 130 v12 h12 M24 130 v12 h-12" />
            </g>
            {/* landmarks */}
            <g className={`g ${on(2)}`}>
              {[[-6, 115], [6, 115], [0, 121], [-5, 127], [5, 127]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="1.6" className="ivss-dot" />)}
            </g>
            <g className={`g ${on(3)}`}>
              <text x="-36" y="86" className="ivss-tag">SUBJ-0427</text>
            </g>
          </g>

          <text x="28" y="36" className="ivss-t">CAM-01 · LIVE</text>
          <circle cx="112" cy="33" r="3" className="ivss-rec" />
        </g>

        {/* ── connectors ── */}
        <g className="ivss-wire">
          <path d="M346 116 H368 M368 38 V200 M368 38 H390 M368 94 H390 M368 150 H390 M368 200 H390" className={`g ${on(1)}`} />
          <path d="M181 216 V240" className={`flow g ${on(1)}`} />
          <path d="M507 216 V240" className={`flow g ${on(4)}`} />
          <path d="M346 116 H368 M368 38 V200 M368 38 H390 M368 94 H390 M368 150 H390 M368 200 H390" className={`flow g ${on(2)}`} />
        </g>

        {/* ── analysis modules ── */}
        {[
          { y: 16, label: 'FACE MATCH', val: '92%', k: 0.92 },
          { y: 72, label: 'EMOTION', val: 'TENSE', k: 0.68 },
          { y: 128, label: 'BEHAVIOR', val: 'LOITERING', k: 0.75 },
        ].map(m => (
          <g key={m.label} className={`ivss-mod g ${on(2)}`}>
            <rect x="390" y={m.y} width="234" height="44" rx="8" className="ivss-panel" />
            <text x="402" y={m.y + 17} className="ivss-t">{m.label}</text>
            <text x="612" y={m.y + 17} textAnchor="end" className="ivss-tag">{m.val}</text>
            <rect x="402" y={m.y + 28} width="210" height="3" className="ivss-track-bg" />
            <rect x="402" y={m.y + 28} width="210" height="3" className="ivss-fill" style={{ transform: `scaleX(${stage >= 2 ? m.k : 0})` }} />
          </g>
        ))}

        {/* ── threat index ── */}
        <g className={`ivss-mod g ${on(3)}`}>
          <rect x="390" y="184" width="234" height="32" rx="8" className="ivss-panel" />
          <text x="402" y="204" className="ivss-t">THREAT</text>
          {segs.map(i => (
            <rect key={i} x={452 + i * 16} y="195" width="12" height="10" className={`ivss-seg ${stage >= 3 && i < 8 ? 'on' : ''}`} style={{ transitionDelay: `${i * 70}ms` }} />
          ))}
        </g>

        {/* ── operator console ── */}
        <rect x="16" y="240" width="608" height="124" rx="10" className="ivss-panel" />
        <text x="28" y="262" className="ivss-t">OPERATOR CONSOLE</text>
        <g className={`g ${on(4)}`}>
          <rect x="500" y="250" width="112" height="18" rx="9" className="ivss-chip" />
          <text x="556" y="262" textAnchor="middle" className="ivss-chip-t">HUMAN REVIEW</text>
        </g>
        {[
          { y: 274, n: 1, t: '10:42:07   SUBJ-0427   DETECTED' },
          { y: 300, n: 2, t: '10:42:09   SUBJ-0427   ANALYZED' },
          { y: 326, n: 4, t: '10:42:11   SUBJ-0427   ALERT · AWAITING OPERATOR' },
        ].map(r => (
          <g key={r.n} className={`g ${on(r.n)}`}>
            <rect x="28" y={r.y} width="584" height="22" rx="4" className={r.n === 4 ? `ivss-alert ${stage === 4 ? 'pulse' : ''}` : 'ivss-row'} />
            <text x="40" y={r.y + 15} className={r.n === 4 ? 'ivss-alert-t' : 'ivss-t'}>{r.t}</text>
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
