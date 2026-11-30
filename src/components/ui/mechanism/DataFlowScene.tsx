import { useState } from 'react'
import { ink, tx, type SceneProps } from './shared'

/*
 * DataFlow — records captured at each process stage flow into one unified store, light up a live HQ
 * dashboard, get reconciled against targets (corrections are appended, never overwritten), and are
 * compiled into an automated report. Hover a bar on the dashboard for its site value.
 */
const SRC = [
  { y: 96, hy: 140, t: '08:02' },
  { y: 168, hy: 168, t: '08:04' },
  { y: 240, hy: 196, t: '08:05' },
]
const BARS = [34, 52, 44, 62, 48]
const BASE = 150
const FLAG = 2            // bar that misses its target
const TARGET = 52         // target height
const LINE = 'M272 206 L286 200 L300 204 L314 192 L328 196 L342 184 L356 188 L364 180'

export function DataFlowScene({ stage, locale, reduce }: SceneProps) {
  const L = (en: string, id: string) => tx(locale, en, id)
  const [hover, setHover] = useState<number | null>(null)
  const live = stage >= 2
  const done = stage >= 4

  const ledger = [
    L('▸ 08:02  A · intake logged', '▸ 08:02  A · input dicatat'),
    L('▸ 08:05  B · merged to store', '▸ 08:05  B · masuk data terpadu'),
    L('▸ 08:09  HQ view updated', '▸ 08:09  tampilan HQ diperbarui'),
    L('▸ 08:14  CORRECTION · orig kept', '▸ 08:14  KOREKSI · asli tersimpan'),
  ]
  const trace = [
    L('CAPTURE AT SOURCE', 'DATA DITANGKAP DI SUMBER'),
    L('INTEGRATE RECORDS', 'REKAMAN DIINTEGRASIKAN'),
    L('LIVE MONITORING', 'PEMANTAUAN LANGSUNG'),
    L('RECONCILE + AUDIT', 'REKONSILIASI + AUDIT'),
    L('AUTOMATED REPORT', 'LAPORAN OTOMATIS'),
  ]

  return (
    <>
      <rect x="16" y="16" width="364" height="334" rx="10" className="mx-panel" />

      {/* process-stage sources */}
      {SRC.map((s, i) => (
        <g key={i}>
          <rect x="32" y={s.y - 22} width="70" height="44" rx="6" className="mx-fill" style={{ fill: stage === 0 ? ink(0.14) : ink(0.05), stroke: stage === 0 ? 'var(--fg)' : ink(0.45) }} strokeWidth="1" />
          <text x="67" y={s.y - 4} className={`mid sm ${stage === 0 ? 'b' : ''}`}>{L('STAGE', 'TAHAP')} {'ABC'[i]}</text>
          <text x="67" y={s.y + 11} className="mid sm mx-fade" style={{ opacity: 0.85 }}>{`● ${s.t}`}</text>
          {/* rail to the unified store */}
          <g className="ivss-wire">
            <path className={stage >= 1 ? 'flow' : ''} d={`M102 ${s.y} C130 ${s.y} 130 ${s.hy} 156 ${s.hy}`} style={{ opacity: stage >= 1 ? 1 : 0.35 }} />
          </g>
          {stage >= 1 && !reduce && (
            <circle r="2.8" style={{ fill: 'var(--fg)' }}>
              <animateMotion dur={`${2 + i * 0.35}s`} begin={`${i * 0.4}s`} repeatCount="indefinite" path={`M102 ${s.y} C130 ${s.y} 130 ${s.hy} 156 ${s.hy}`} />
            </circle>
          )}
        </g>
      ))}

      {/* unified store */}
      <rect x="156" y="112" width="76" height="112" rx="8" className="mx-fill" style={{ fill: ink(stage >= 1 ? 0.08 : 0.03), stroke: stage >= 1 ? 'var(--fg)' : ink(0.4) }} strokeWidth="1" strokeDasharray={stage >= 1 ? undefined : '3 4'} />
      {[0, 1, 2, 3, 4, 5].map(i => (
        <rect key={i} x="168" y={124 + i * 16} width="52" height="8" rx="2" className="mx-fill" style={{ fill: stage >= 1 ? 'var(--fg)' : ink(0.1), opacity: stage >= 1 ? 0.35 + (i % 3) * 0.2 : 1, transitionDelay: `${i * 70}ms` }} />
      ))}
      <text x="194" y="240" className="mid sm">{L('UNIFIED STORE', 'DATA TERPADU')}</text>

      {/* store → dashboard */}
      <g className="ivss-wire"><path className={live ? 'flow' : ''} d="M232 168 H262" style={{ opacity: live ? 1 : 0.3 }} /></g>

      {/* HQ dashboard */}
      <rect x="262" y="52" width="110" height="178" rx="8" style={{ fill: ink(0.05), stroke: live ? 'var(--fg)' : ink(0.4) }} strokeWidth="1" className="mx-fill" />
      <text x="320" y="69" className="mid sm b">{L('HQ LIVE', 'HQ LANGSUNG')}</text>
      {live && <circle cx="272" cy="66" r="2.6" className="ivss-rec" />}
      {BARS.map((h, i) => {
        const x = 272 + i * 20
        const flagged = stage >= 3 && i === FLAG
        return (
          <g key={i} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(v => (v === i ? null : v))} style={{ cursor: live ? 'pointer' : 'default' }}>
            <rect x={x - 3} y={BASE - 70} width="18" height="84" fill="transparent" />
            <rect x={x} y={BASE - h} width="12" height={h} rx="1.5" className="mx-fill"
              style={{ fill: flagged ? ink(0.12) : 'var(--fg)', opacity: flagged ? 1 : hover === i ? 1 : 0.78, stroke: flagged ? 'var(--fg)' : 'none', transformBox: 'fill-box', transformOrigin: 'center bottom', transform: `scaleY(${live ? 1 : 0.04})`, transitionDelay: `${i * 90}ms` }}
              strokeWidth="1" strokeDasharray={flagged ? '2 2' : undefined} />
            <text x={x + 6} y={BASE + 11} className="mid sm">{`S${i + 1}`}</text>
            {hover === i && live && <text x={x + 6} y={BASE - h - 6} className="mid sm b">{`S${i + 1} · ${h}`}</text>}
          </g>
        )
      })}
      {/* target line + discrepancy flag */}
      <g className="mx-fade" style={{ opacity: stage >= 3 ? 1 : 0 }}>
        <line x1="268" y1={BASE - TARGET} x2="368" y2={BASE - TARGET} style={{ stroke: 'var(--fg)' }} strokeWidth="1" strokeDasharray="3 3" />
        <g transform={`translate(${272 + FLAG * 20 + 6} ${BASE - BARS[FLAG] - 16})`}>
          <circle r="6.5" style={{ fill: 'var(--fg)' }} />
          <text y="3" className="mid inv b">!</text>
        </g>
      </g>
      {/* trend line */}
      <path d={LINE} pathLength={1} fill="none" className="mx-draw" style={{ stroke: 'var(--fg)', strokeDasharray: 1, strokeDashoffset: live ? 0 : 1, opacity: live ? 1 : 0 }} strokeWidth="1.4" />
      {live && !reduce && (
        <circle r="3" style={{ fill: 'var(--fg)' }}>
          <animate attributeName="cx" values="364;364" dur="1s" repeatCount="indefinite" />
          <animate attributeName="cy" values="180;180" dur="1s" repeatCount="indefinite" />
          <animate attributeName="r" values="3;6;3" dur="1.6s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="1;.3;1" dur="1.6s" repeatCount="indefinite" />
        </circle>
      )}
      <line x1="272" y1="226" x2="364" y2="226" style={{ stroke: ink(0.2) }} strokeWidth="1" />

      {/* report delay comparison */}
      <g className="mx-fade" style={{ opacity: done ? 1 : 0 }}>
        <text x="40" y="280" className="sm">{L('REPORT DELAY', 'KETERLAMBATAN LAPORAN')}</text>
        <text x="40" y="298">{L('MANUAL', 'MANUAL')}</text>
        <rect x="112" y="290" width="236" height="8" rx="2" style={{ fill: ink(0.14), stroke: ink(0.5) }} strokeDasharray="3 3" strokeWidth="1" />
        <text x="40" y="318">{L('INTEGRATED', 'TERINTEGRASI')}</text>
        <rect x="112" y="310" width={done ? 56 : 0} height="8" rx="2" className="mx-fill" style={{ fill: 'var(--fg)', transition: 'width .9s cubic-bezier(.2,.7,.2,1)' }} />
      </g>

      {/* legend */}
      <g>
        <circle cx="38" cy="338" r="2.8" style={{ fill: 'var(--fg)' }} />
        <text x="46" y="341">{L('LIVE RECORD', 'REKAMAN LANGSUNG')}</text>
        <line x1="152" y1="338" x2="172" y2="338" style={{ stroke: 'var(--fg)' }} strokeDasharray="3 3" />
        <text x="178" y="341">{L('TARGET', 'TARGET')}</text>
        <g transform="translate(246 338)"><circle r="5.5" style={{ fill: 'var(--fg)' }} /><text y="3" className="mid inv b sm">!</text></g>
        <text x="256" y="341">{L('DISCREPANCY', 'SELISIH')}</text>
      </g>

      {/* audit ledger → automated report */}
      <rect x="392" y="16" width="232" height="176" rx="10" className="mx-panel" />
      <text x="404" y="35">{L('AUDIT LEDGER', 'BUKU AUDIT')}</text>
      {ledger.map((row, i) => (
        <text key={row} x="416" y={68 + i * 22} className={`mx-fade ${stage === i ? 'b' : ''}`} style={{ opacity: stage >= i && !done ? 1 : 0, transitionDelay: `${i * 40}ms` }}>{row}</text>
      ))}
      <rect x="404" y="46" width="208" height="134" rx="8" fill="none" style={{ stroke: ink(0.22), opacity: done ? 0 : 1 }} strokeDasharray="3 4" className="mx-fade" />
      <g className="mx-mv" style={{ transform: `translate(${done ? 0 : 56}px,0px)`, opacity: done ? 1 : 0 }}>
        <rect x="404" y="46" width="208" height="134" rx="8" style={{ fill: 'var(--fg)', stroke: 'var(--fg)' }} />
        <text x="416" y="66" className="b inv">{L('AUTOMATED REPORT', 'LAPORAN OTOMATIS')}</text>
        <text x="416" y="90" className="inv">{L('▸ Production by stage', '▸ Produksi per tahap')}</text>
        <text x="416" y="110" className="inv">{L('▸ Discrepancies flagged', '▸ Selisih ditandai')}</text>
        <text x="416" y="130" className="inv">{L('▸ Corrections traceable', '▸ Koreksi dapat dilacak')}</text>
        <rect x="416" y="146" width="184" height="20" rx="10" fill="none" style={{ stroke: 'var(--bg)' }} strokeWidth="1" />
        <text x="508" y="159" className="mid sm inv">{L('DELIVERED TO HQ ✓', 'TERKIRIM KE HQ ✓')}</text>
      </g>
      <g className="ivss-wire"><path className={done ? 'flow' : ''} d="M380 150C392 150 392 113 404 113" style={{ opacity: done ? 1 : 0 }} /></g>

      {/* trace */}
      <rect x="392" y="204" width="232" height="146" rx="10" className="mx-panel" />
      <text x="404" y="223">{L('DATA TRACE', 'JEJAK DATA')}</text>
      {trace.map((row, i) => (
        <g key={row} className="mx-fade" style={{ opacity: stage >= i ? 1 : 0.15 }}>
          <rect x="404" y={231 + i * 23} width="208" height="19" rx="4" style={{ fill: stage === i ? ink(0.12) : ink(0.04) }} />
          <text x="414" y={244 + i * 23} className={stage === i ? 'b' : ''}>{`0${i + 1}  ${stage === i ? '▸ ' : ''}${row}`}</text>
        </g>
      ))}
    </>
  )
}
