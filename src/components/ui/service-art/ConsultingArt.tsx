import { ink, tx, type SceneProps } from '../mechanism/shared'
import { SidePanels } from './parts'

/* Consulting — a tangle of systems is assessed, ranked on an impact/effort grid, turned into a phased plan, then guided with checkpoints. */
// [tangle x, tangle y, grid x, grid y, label en, label id]
const N: [number, number, number, number, string, string][] = [
  [70, 80, 84, 64, 'CRM', 'CRM'],
  [310, 70, 112, 90, 'WEBSITE', 'WEBSITE'],
  [190, 130, 190, 66, 'ERP', 'ERP'],
  [60, 200, 82, 150, 'NETWORK', 'JARINGAN'],
  [320, 190, 190, 164, 'REPORTS', 'LAPORAN'],
  [200, 232, 178, 122, 'BACKUP', 'BACKUP'],
]
const TANGLE: [number, number][] = [[0, 2], [1, 2], [2, 3], [2, 4], [0, 3], [1, 4], [3, 5], [4, 5], [0, 5], [1, 5]]

export function ConsultingArt({ stage, locale, reduce }: SceneProps) {
  const L = (en: string, id: string) => tx(locale, en, id)
  const sorted = stage >= 2, planned = stage >= 3, guided = stage >= 4
  const pos = (n: (typeof N)[number]) => (sorted ? [n[2], n[3]] : [n[0], n[1]])

  const panels = [
    [L('DISCOVER', 'TELUSURI'), L('▸ Listen to goals + pain points', '▸ Dengar tujuan + kendala'), L('▸ Inventory systems + costs', '▸ Inventaris sistem + biaya'), L('▸ Map how work really flows', '▸ Petakan alur kerja nyata'), L('▸ Name the real constraints', '▸ Sebutkan kendala sebenarnya')],
    [L('ASSESS', 'NILAI'), L('▸ Technical + security review', '▸ Tinjauan teknis + keamanan'), L('▸ Risk + dependency check', '▸ Cek risiko + ketergantungan'), L('▸ Cost + licence audit', '▸ Audit biaya + lisensi'), L('▸ Findings in plain language', '▸ Temuan dalam bahasa sederhana')],
    [L('PRIORITISE', 'PRIORITASKAN'), L('▸ Score by impact and effort', '▸ Nilai dari dampak dan upaya'), L('▸ Quick wins first', '▸ Kemenangan cepat dulu'), L('▸ Defer or drop the rest', '▸ Tunda atau buang sisanya'), L('▸ Agree the order with you', '▸ Sepakati urutannya bersama')],
    [L('PLAN', 'RENCANAKAN'), L('▸ Phased roadmap + owners', '▸ Peta jalan bertahap + PIC'), L('▸ Budget ranges per phase', '▸ Kisaran anggaran per fase'), L('▸ Build vs buy decisions', '▸ Keputusan bangun vs beli'), L('▸ Risks + fallbacks noted', '▸ Risiko + cadangan dicatat')],
    [L('GUIDE', 'DAMPINGI'), L('▸ Vendor + proposal review', '▸ Tinjau vendor + proposal'), L('▸ Checkpoint each milestone', '▸ Titik periksa tiap tonggak'), L('▸ Hands-on help when needed', '▸ Bantuan langsung bila perlu'), L('▸ Roadmap kept current', '▸ Peta jalan selalu terbarui')],
  ]
  const trace = [L('DISCOVER', 'TELUSURI'), L('ASSESS', 'NILAI'), L('PRIORITISE', 'PRIORITASKAN'), L('PLAN THE ROADMAP', 'RENCANAKAN PETA JALAN'), L('GUIDE DELIVERY', 'DAMPINGI PELAKSANAAN')]

  return (
    <>
      <rect x="16" y="16" width="364" height="334" rx="10" className="mx-panel" />

      {/* impact / effort grid */}
      <g className="mx-fade" style={{ opacity: sorted ? 1 : 0 }}>
        <rect x="44" y="40" width="190" height="150" rx="4" fill="none" style={{ stroke: ink(0.5) }} strokeWidth="1" />
        <line x1="139" y1="40" x2="139" y2="190" style={{ stroke: ink(0.25) }} strokeDasharray="3 4" />
        <line x1="44" y1="115" x2="234" y2="115" style={{ stroke: ink(0.25) }} strokeDasharray="3 4" />
        <rect x="46" y="42" width="91" height="71" rx="3" style={{ fill: ink(0.07) }} />
        <text x="92" y="112" className="mid sm b">{L('DO FIRST', 'LAKUKAN DULU')}</text>
        <text x="139" y="204" className="mid sm">{L('EFFORT →', 'UPAYA →')}</text>
        <text x="30" y="118" className="sm" transform="rotate(-90 30 118)" style={{ textAnchor: 'middle' }}>{L('IMPACT →', 'DAMPAK →')}</text>
      </g>

      {/* tangle */}
      {TANGLE.map(([a, b], i) => {
        const [ax, ay] = pos(N[a]), [bx, by] = pos(N[b])
        return <path key={i} d={`M${ax} ${ay} Q${(ax + bx) / 2 + (i % 2 ? 30 : -30)} ${(ay + by) / 2 + 18} ${bx} ${by}`} fill="none" className="mx-fade" style={{ stroke: ink(0.4), opacity: sorted ? 0.08 : stage === 1 ? 0.35 : 0.6, transition: 'opacity .8s, d .9s' }} strokeWidth="1" />
      })}
      {N.map((n, i) => {
        const [x, y] = pos(n)
        const first = sorted && i < 2
        return (
          <g key={i} className="mx-mv" style={{ transform: `translate(${x}px,${y}px)` }}>
            <rect x="-26" y="-11" width="52" height="22" rx="4" className="mx-fill" style={{ fill: first ? 'var(--fg)' : ink(0.06), stroke: 'var(--fg)' }} strokeWidth="1" />
            <text y="3" className={`mid sm ${first ? 'inv b' : ''}`}>{L(n[4], n[5])}</text>
          </g>
        )
      })}
      {/* assessment lens */}
      {stage === 1 && !reduce && (
        <circle r="50" fill="none" style={{ stroke: 'var(--fg)' }} strokeWidth="1.2" strokeDasharray="4 4">
          <animate attributeName="cx" values="80;300;80" dur="4.6s" repeatCount="indefinite" />
          <animate attributeName="cy" values="100;180;100" dur="4.6s" repeatCount="indefinite" />
        </circle>
      )}
      {stage === 1 && reduce && <circle cx="190" cy="140" r="50" fill="none" style={{ stroke: ink(0.5) }} strokeDasharray="4 4" />}

      {/* roadmap */}
      <g className="mx-fade" style={{ opacity: planned ? 1 : 0 }}>
        <text x="30" y="236" className="sm">{L('ROADMAP', 'PETA JALAN')}</text>
        {[[0, 100, 'PHASE 1', 'FASE 1'], [90, 120, 'PHASE 2', 'FASE 2'], [200, 130, 'PHASE 3', 'FASE 3']].map(([x, w, en, id], i) => (
          <g key={i}>
            <rect x={30 + (x as number)} y={246 + i * 22} width={planned ? (w as number) : 0} height="16" rx="3" className="mx-fill" style={{ fill: i === 0 ? 'var(--fg)' : ink(0.12), stroke: 'var(--fg)', transition: 'width 1s cubic-bezier(.2,.7,.2,1)', transitionDelay: `${i * 250}ms` }} strokeWidth="1" />
            <text x={30 + (x as number) + 8} y={257 + i * 22} className={`sm ${i === 0 ? 'inv b' : ''}`} style={{ opacity: planned ? 1 : 0 }}>{L(en as string, id as string)}</text>
          </g>
        ))}
      </g>
      {/* checkpoints */}
      <g className="mx-fade" style={{ opacity: guided ? 1 : 0 }}>
        {[130, 220, 330].map((x, i) => (
          <g key={x} transform={`translate(${x} ${[254, 276, 298][i]})`}>
            <path d="M0 -9 L9 0 L0 9 L-9 0Z" style={{ fill: 'var(--bg)', stroke: 'var(--fg)' }} strokeWidth="1.2" />
            <path d="M-3.5 0 L-1 2.5 L3.5 -2.5" fill="none" style={{ stroke: 'var(--fg)' }} strokeWidth="1.2" strokeLinecap="round" />
          </g>
        ))}
        <text x="200" y="332" className="mid sm b">{L('CHECKPOINT AT EVERY MILESTONE', 'TITIK PERIKSA DI SETIAP TONGGAK')}</text>
      </g>
      {guided && !reduce && (
        <rect y="244" width="2" height="68" style={{ fill: 'var(--fg)', opacity: 0.6 }}>
          <animate attributeName="x" values="30;360;30" dur="6s" repeatCount="indefinite" />
        </rect>
      )}

      <SidePanels stage={stage} panels={panels} trace={trace} traceTitle={L('ENGAGEMENT TRACE', 'JEJAK PENDAMPINGAN')} />
    </>
  )
}
