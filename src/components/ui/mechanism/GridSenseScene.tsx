import { ink, smooth, tx, type SceneProps } from './shared'

/* GridSense — engineering load chart. Meter samples → baseline + peak window → shifted curve → recommendations. */
const X0 = 44
const DX = 24
const YB = 232
const YH = 184
const LOAD = [0.3, 0.28, 0.26, 0.25, 0.26, 0.3, 0.4, 0.55, 0.7, 0.8, 0.85, 0.82, 0.78, 0.8, 0.86, 0.92, 0.96, 0.9, 0.78, 0.65, 0.52, 0.42, 0.36, 0.32, 0.3]
const SHIFT = LOAD.map((v, i) => (i >= 14 && i <= 18 ? [0.76, 0.78, 0.8, 0.78, 0.72][i - 14] : i >= 19 && i <= 22 ? [0.7, 0.62, 0.52, 0.44][i - 19] : v))
const px = (i: number) => X0 + i * DX
const py = (v: number) => YB - v * YH
const BASE = smooth(LOAD.map((v, i) => [px(i), py(v)] as [number, number]))
const ALT = smooth(SHIFT.map((v, i) => [px(i), py(v)] as [number, number]))
const GAP = 9

export function GridSenseScene({ stage, locale, reduce }: SceneProps) {
  const L = (en: string, id: string) => tx(locale, en, id)
  const cards = [
    { h: L('PEAK-LOAD WARNING', 'PERINGATAN BEBAN PUNCAK'), a: L('14:00–18:00 above baseline', '14:00–18:00 di atas baseline'), b: L('demand near cap', 'beban mendekati batas') },
    { h: L('SHIFT SUGGESTION', 'SARAN PERGESERAN'), a: L('Pre-cool at 12:00 instead', 'Pra-dinginkan pukul 12:00'), b: L('3 options compared', '3 opsi dibandingkan') },
    { h: L('SAVINGS TRACKER', 'PELACAK PENGHEMATAN'), a: L('est. −16% peak demand', 'est. −16% beban puncak'), b: '' },
  ]

  return (
    <>
      <rect x="16" y="16" width="608" height="244" rx="6" className="mx-panel" />
      <text x="28" y="34">{L('BUILDING LOAD · 24 H (kW)', 'BEBAN BANGUNAN · 24 J (kW)')}</text>

      {/* grid + axes */}
      {[0.25, 0.5, 0.75, 1].map(v => (
        <line key={v} x1={X0} x2={X0 + 24 * DX} y1={py(v)} y2={py(v)} style={{ stroke: ink(0.1) }} strokeWidth="1" />
      ))}
      <line x1={X0} x2={X0 + 24 * DX} y1={YB} y2={YB} style={{ stroke: ink(0.5) }} strokeWidth="1" />
      {[0, 6, 12, 18, 24].map(h => (
        <g key={h}>
          <line x1={px(h)} x2={px(h)} y1={YB} y2={YB + 4} style={{ stroke: ink(0.5) }} />
          <text x={px(h)} y={YB + 16} className="mid sm">{String(h).padStart(2, '0')}:00</text>
        </g>
      ))}

      {/* peak window + baseline */}
      <g className="mx-fade" style={{ opacity: stage >= 1 ? 1 : 0 }}>
        <rect x={px(14)} y="44" width={4 * DX} height={YB - 44} style={{ fill: ink(0.07) }} />
        <line x1={px(14)} x2={px(14)} y1="44" y2={YB} style={{ stroke: 'var(--fg)' }} strokeDasharray="2 3" />
        <line x1={px(18)} x2={px(18)} y1="44" y2={YB} style={{ stroke: 'var(--fg)' }} strokeDasharray="2 3" />
        <text x={px(14) + 4} y="40" className="b sm">{L('PEAK WINDOW', 'JENDELA PUNCAK')}</text>
        <line x1={X0} x2={X0 + 24 * DX} y1={py(0.6)} y2={py(0.6)} style={{ stroke: ink(0.6) }} strokeDasharray="6 4" />
        <text x={X0 + 6} y={py(0.6) - 5} className="sm">{L('BASELINE', 'BASELINE')}</text>
      </g>

      {/* curves */}
      <path d={BASE} fill="none" pathLength={1} className="mx-draw mx-drawin" strokeDasharray="1" strokeDashoffset="0" strokeWidth="2" strokeLinecap="round" style={{ stroke: 'var(--fg)', opacity: stage >= 2 ? 0.4 : 1 }} />
      <path d={ALT} fill="none" pathLength={1} className="mx-draw" strokeDasharray="1" strokeDashoffset={stage >= 2 ? 0 : 1} strokeWidth="2" strokeLinecap="round" style={{ stroke: 'var(--fg)', opacity: stage >= 2 ? 1 : 0 }} />
      <g className="mx-fade" style={{ opacity: stage >= 2 ? 1 : 0 }}>
        <line x1={px(16)} x2={px(16)} y1={py(LOAD[16]) + 4} y2={py(SHIFT[16]) - 4} style={{ stroke: 'var(--fg)' }} strokeWidth="1.2" />
        <polygon points={`${px(16) - 3},${py(SHIFT[16]) - 8} ${px(16) + 3},${py(SHIFT[16]) - 8} ${px(16)},${py(SHIFT[16]) - 3}`} style={{ fill: 'var(--fg)' }} />
        <text x={px(16) + 8} y={py(0.9)} className="b sm">{L('≈ −16% PEAK', '≈ −16% PUNCAK')}</text>
      </g>

      {/* meter samples */}
      {LOAD.map((v, i) => i === GAP ? (
        <g key={i}>
          <circle cx={px(i)} cy={py(v)} r="3.6" fill="none" style={{ stroke: 'var(--fg)', background: 'var(--bg)' }} strokeDasharray="2 2" />
          <text x={px(i)} y={py(v) - 10} className="mid b sm">{L('GAP', 'CELAH')}</text>
        </g>
      ) : (
        <circle key={i} cx={px(i)} cy={py(v)} r="1.9" className="mx-pop" style={{ fill: 'var(--fg)', animationDelay: `${i * 45}ms`, opacity: stage >= 2 ? 0.35 : 1 }} />
      ))}

      {/* recommendation cards */}
      {cards.map((c, i) => (
        <g key={c.h} className="mx-mv" style={{ transform: `translate(${16 + i * 208}px,${stage >= 3 ? 274 : 284}px)`, opacity: stage >= 3 ? 1 : 0.15 }}>
          <rect width="192" height="72" rx="6" className="mx-fill" style={{ fill: ink(0.04), stroke: stage >= 4 ? 'var(--fg)' : ink(0.35) }} />
          <rect width="3" height="72" style={{ fill: 'var(--fg)' }} />
          <text x="14" y="20" className="b sm">{c.h}</text>
          <text x="14" y="38">{c.a}</text>
          {c.b && <text x="14" y="54" className="sm">{c.b}</text>}
          {i === 2 && (
            <>
              <rect x="14" y="50" width="164" height="6" rx="3" style={{ fill: ink(0.14) }} />
              <rect x="14" y="50" width="164" height="6" rx="3" style={{ fill: 'var(--fg)', transformBox: 'fill-box', transformOrigin: 'left center', transform: `scaleX(${stage >= 4 ? 0.42 : 0})`, transition: reduce ? 'none' : 'transform 1.2s cubic-bezier(.2,.7,.2,1)' }} />
            </>
          )}
          <g className="mx-fade" style={{ opacity: stage >= 4 ? 1 : 0 }}>
            <rect x="120" y="8" width="62" height="14" rx="7" style={{ fill: 'var(--fg)' }} />
            <text x="151" y="18" className="inv mid sm">{L('FOR REVIEW', 'UNTUK DITINJAU')}</text>
          </g>
        </g>
      ))}
    </>
  )
}
