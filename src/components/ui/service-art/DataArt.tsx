import { ink, tx, type SceneProps } from '../mechanism/shared'

/*
 * Data and BI — five sources give five answers to the same question; pipelines bring them into one store,
 * the store is cleaned and modelled so totals match, a dashboard grows on top, and an alert fires when a
 * measure crosses its limit.
 * Stage 0 inventory · 1 connect · 2 clean + model · 3 visualise · 4 alert + refine.
 */
const SRC = [
  { x: 34, dy: 0, en: 'SPREADSHEET', id: 'SPREADSHEET', v: '1,204' },
  { x: 102, dy: 6, en: 'ACCOUNTING', id: 'AKUNTANSI', v: '1,198' },
  { x: 170, dy: -4, en: 'CRM', id: 'CRM', v: '1,210' },
  { x: 238, dy: 5, en: 'POS', id: 'KASIR', v: '1,204' },
  { x: 306, dy: -2, en: 'WEB / API', id: 'WEB / API', v: '1,187' },
]
const TX = [132, 165, 198, 231, 264]       // where each pipe enters the store
const ROWS = [150, 150, 150, 128, 150, 140] // raw row widths in the store
const DUP = [2, 4]                          // duplicate rows
const BARS = [26, 38, 32, 52, 40]
const BASE = 322
const FLAG = 3
const LIMIT = 46

function Side({ stage, head, panels, trace }: { stage: number; head: string; panels: string[][]; trace: string[] }) {
  return (
    <>
      <rect x="392" y="16" width="232" height="176" rx="10" className="mx-panel" />
      {panels.map((rows, i) => (
        <g key={i} className="mx-fade" style={{ opacity: stage === i ? 1 : 0 }}>
          <text x="404" y="36" className="b">{rows[0]}</text>
          {rows.slice(1).map((r, j) => <text key={j} x="404" y={68 + j * 26}>{r}</text>)}
        </g>
      ))}
      <line x1="404" y1="46" x2="612" y2="46" style={{ stroke: ink(0.22) }} strokeWidth="1" />
      <rect x="392" y="204" width="232" height="146" rx="10" className="mx-panel" />
      <text x="404" y="223">{head}</text>
      {trace.map((row, i) => (
        <g key={row} className="mx-fade" style={{ opacity: stage >= i ? 1 : 0.15 }}>
          <rect x="404" y={231 + i * 23} width="208" height="19" rx="4" style={{ fill: stage === i ? ink(0.12) : ink(0.04) }} />
          <text x="414" y={244 + i * 23} className={stage === i ? 'b' : ''}>{`0${i + 1}  ${stage === i ? '▸ ' : ''}${row}`}</text>
        </g>
      ))}
    </>
  )
}

export function DataArt({ stage, locale, reduce }: SceneProps) {
  const L = (en: string, id: string) => tx(locale, en, id)
  const linked = stage >= 1
  const clean = stage >= 2
  const live = stage >= 3
  const alert = stage >= 4

  const panels = [
    [L('INVENTORY', 'INVENTARISASI'), L('▸ Every source listed', '▸ Setiap sumber didaftar'), L('▸ Owners + definitions noted', '▸ Pemilik + definisi dicatat'), L('▸ Mismatches found', '▸ Ketidakcocokan ditemukan'), L('▸ Priorities agreed', '▸ Prioritas disepakati')],
    [L('CONNECT', 'HUBUNGKAN'), L('▸ A connector per source', '▸ Konektor tiap sumber'), L('▸ Scheduled loads', '▸ Pemuatan terjadwal'), L('▸ Retries on failure', '▸ Coba ulang saat gagal'), L('▸ Raw copy kept', '▸ Salinan mentah disimpan')],
    [L('CLEAN + MODEL', 'BERSIHKAN + MODELKAN'), L('▸ Duplicates removed', '▸ Duplikat dihapus'), L('▸ Formats standardised', '▸ Format distandarkan'), L('▸ Totals match the source', '▸ Total cocok dengan sumber'), L('▸ Corrections logged', '▸ Koreksi dicatat')],
    [L('VISUALISE', 'VISUALISASI'), L('▸ Views built per decision', '▸ Tampilan per keputusan'), L('▸ Drill-down to the record', '▸ Drill-down ke rekaman'), L('▸ Role-based access', '▸ Akses berdasarkan peran'), L('▸ Scheduled reports', '▸ Laporan terjadwal')],
    [L('ALERT + REFINE', 'PERINGATAN + PERBAIKI'), L('▸ Limits set with owners', '▸ Ambang ditetapkan bersama'), L('▸ Alerts to chat or email', '▸ Peringatan ke chat/email'), L('▸ Usage reviewed monthly', '▸ Penggunaan ditinjau bulanan'), L('▸ Views pruned + improved', '▸ Tampilan dirapikan')],
  ]
  const trace = [L('INVENTORY', 'INVENTARISASI'), L('CONNECT SOURCES', 'HUBUNGKAN SUMBER'), L('CLEAN + MODEL', 'BERSIHKAN + MODEL'), L('VISUALISE', 'VISUALISASI'), L('ALERT + REFINE', 'PERINGATAN + PERBAIKI')]

  return (
    <>
      <rect x="16" y="16" width="364" height="334" rx="10" className="mx-panel" />

      {/* heading above the sources */}
      <g className="mx-fade" style={{ opacity: stage === 0 ? 1 : 0 }}><text x="34" y="34">{L('SAME METRIC · FIVE ANSWERS', 'METRIK SAMA · LIMA JAWABAN')}</text></g>
      <g className="mx-fade" style={{ opacity: stage === 1 ? 1 : 0 }}><text x="34" y="34">{L('FIVE SOURCES · ONE PIPELINE EACH', 'LIMA SUMBER · SATU PIPELINE TIAP')}</text></g>
      <g className="mx-fade" style={{ opacity: stage >= 2 ? 1 : 0 }}><text x="34" y="34" className="b">{L('SAME METRIC · ONE ANSWER', 'METRIK SAMA · SATU JAWABAN')}</text></g>

      {/* sources */}
      {SRC.map((s, i) => (
        <g key={i} className="mx-mv" style={{ transform: `translateY(${linked ? 0 : s.dy}px)` }}>
          <rect x={s.x} y="44" width="60" height="36" rx="5" className="mx-fill" style={{ fill: clean ? ink(0.1) : ink(0.04), stroke: clean ? 'var(--fg)' : ink(0.5) }} strokeWidth="1" />
          <text x={s.x + 30} y="57" className="mid sm">{L(s.en, s.id)}</text>
          <text x={s.x + 30} y="72" className="mid b">{clean ? '1,204' : s.v}</text>
        </g>
      ))}
      {/* the mismatch */}
      <g className="mx-fade" style={{ opacity: stage === 0 ? 1 : 0 }}>
        <circle cx="168" cy="100" r="8" style={{ fill: 'var(--fg)' }}>
          {!reduce && stage === 0 && <animate attributeName="r" values="8;10.5;8" dur="1.6s" repeatCount="indefinite" />}
        </circle>
        <text x="168" y="103.5" className="mid inv b">≠</text>
        <text x="184" y="103" className="sm">{L('DO NOT MATCH', 'TIDAK COCOK')}</text>
      </g>

      {/* pipes */}
      {SRC.map((s, i) => {
        const cx = s.x + 30
        const d = `M${cx} 80 C${cx} 102 ${TX[i]} 96 ${TX[i]} 118`
        return (
          <g key={i}>
            <g className="ivss-wire"><path d={d} className={linked ? 'flow' : ''} style={{ opacity: linked ? 1 : 0, transition: 'opacity .5s ease' }} /></g>
            {linked && !reduce && stage <= 2 && (
              <circle r="2.6" style={{ fill: 'var(--fg)' }}>
                <animateMotion dur={`${2 + i * 0.2}s`} begin={`${i * 0.35}s`} repeatCount="indefinite" path={d} />
              </circle>
            )}
          </g>
        )
      })}

      {/* the store */}
      <rect x="110" y="118" width="176" height="74" rx="8" className="mx-fill" style={{ fill: ink(linked ? 0.07 : 0.02), stroke: linked ? 'var(--fg)' : ink(0.35) }} strokeWidth="1" strokeDasharray={linked ? undefined : '3 4'} />
      {ROWS.map((w, i) => {
        const dup = DUP.includes(i)
        return (
          <rect key={i} x="122" y={126 + i * 10} height="6" rx="2" className="mx-fill"
            style={{ fill: 'var(--fg)', width: clean && !dup ? 150 : w, opacity: !linked ? 0.08 : clean && dup ? 0.1 : 0.3 + (i % 3) * 0.18, transition: 'width .7s cubic-bezier(.2,.7,.2,1), opacity .5s ease', transitionDelay: `${i * 60}ms` }} />
        )
      })}
      {clean && DUP.map(i => (
        <line key={i} x1="120" y1={129 + i * 10} x2="276" y2={129 + i * 10} style={{ stroke: 'var(--fg)' }} strokeWidth="1" strokeDasharray="2 2" />
      ))}
      {stage === 2 && !reduce && (
        <rect x="112" width="164" height="2" style={{ fill: 'var(--fg)', opacity: 0.8 }}>
          <animate attributeName="y" values="122;186;122" dur="2.6s" repeatCount="indefinite" />
        </rect>
      )}
      <g className="mx-fade" style={{ opacity: stage === 1 ? 1 : 0 }}><text x="198" y="207" className="mid sm">{L('ONE CENTRAL STORE', 'SATU PENYIMPANAN PUSAT')}</text></g>
      <g className="mx-fade" style={{ opacity: stage >= 2 ? 1 : 0 }}><text x="198" y="207" className="mid sm b">{L('CLEANED + MODELLED · TOTALS MATCH', 'BERSIH + TERMODEL · TOTAL COCOK')}</text></g>

      {/* store → dashboard */}
      <g className="ivss-wire"><path d="M158 192 V226" className={live ? 'flow' : ''} style={{ opacity: clean ? 1 : 0, transition: 'opacity .5s ease' }} /></g>

      {/* dashboard (ghost until stage 3) */}
      <rect x="40" y="226" width="236" height="112" rx="8" fill="none" style={{ stroke: ink(0.35), opacity: live ? 0 : 1 }} strokeWidth="1" strokeDasharray="3 4" className="mx-fade" />
      <g className="mx-fade" style={{ opacity: live ? 1 : 0 }}>
        <rect x="40" y="226" width="236" height="112" rx="8" style={{ fill: ink(0.05), stroke: 'var(--fg)' }} strokeWidth="1" />
        <text x="54" y="241" className="sm b">{L('LIVE DASHBOARD', 'DASBOR LANGSUNG')}</text>
        {live && <circle cx="266" cy="237" r="2.6" className="ivss-rec" />}
        {BARS.map((h, i) => {
          const flagged = alert && i === FLAG
          return (
            <rect key={i} x={56 + i * 24} y={BASE - h} width="14" height={h} rx="1.5" className="mx-fill"
              style={{ fill: flagged ? ink(0.12) : 'var(--fg)', opacity: flagged ? 1 : 0.78, stroke: flagged ? 'var(--fg)' : 'none', transformBox: 'fill-box', transformOrigin: 'center bottom', transform: `scaleY(${live ? 1 : 0.04})`, transitionDelay: `${i * 90}ms` }}
              strokeWidth="1" strokeDasharray={flagged ? '2 2' : undefined} />
          )
        })}
        <line x1="52" y1={BASE} x2="172" y2={BASE} style={{ stroke: ink(0.3) }} strokeWidth="1" />
        <path d="M63 296 L87 284 L111 290 L135 270 L159 282" pathLength={1} fill="none" className="mx-draw" style={{ stroke: 'var(--fg)', strokeDasharray: 1, strokeDashoffset: live ? 0 : 1, opacity: 0.9 }} strokeWidth="1.3" />
        {live && !reduce && (
          <circle cx="159" cy="282" style={{ fill: 'var(--fg)' }}>
            <animate attributeName="r" values="2.5;5;2.5" dur="1.8s" repeatCount="indefinite" />
            <animate attributeName="opacity" values="1;.3;1" dur="1.8s" repeatCount="indefinite" />
          </circle>
        )}
        {/* KPI tiles */}
        {[{ y: 246, en: 'REVENUE', id: 'PENDAPATAN', w: 46 }, { y: 284, en: 'ORDERS', id: 'PESANAN', w: 32 }].map((k, i) => (
          <g key={i}>
            <rect x="186" y={k.y} width="80" height="30" rx="4" style={{ fill: ink(0.05), stroke: ink(0.4) }} strokeWidth="1" />
            <text x="194" y={k.y + 12} className="sm">{L(k.en, k.id)}</text>
            <rect x="194" y={k.y + 18} width="64" height="4" rx="2" style={{ fill: ink(0.18) }} />
            <rect x="194" y={k.y + 18} height="4" rx="2" style={{ fill: 'var(--fg)' }} width={k.w}>
              {!reduce && <animate attributeName="width" values={`${k.w - 6};${k.w + 6};${k.w - 6}`} dur={`${3 + i}s`} repeatCount="indefinite" />}
            </rect>
          </g>
        ))}
      </g>

      {/* alert: limit line, flag, chip */}
      <g className="mx-fade" style={{ opacity: alert ? 1 : 0 }}>
        <line x1="50" y1={BASE - LIMIT} x2="176" y2={BASE - LIMIT} style={{ stroke: 'var(--fg)' }} strokeWidth="1" strokeDasharray="3 3" />
        <g transform={`translate(${56 + FLAG * 24 + 7} ${BASE - BARS[FLAG] - 11})`}>
          <circle r="6.5" style={{ fill: 'var(--fg)' }}>
            {!reduce && alert && <animate attributeName="r" values="6.5;8;6.5" dur="1.4s" repeatCount="indefinite" />}
          </circle>
          <text y="3" className="mid inv b sm">!</text>
        </g>
      </g>
      <g className="ivss-wire"><path d="M276 281 H288" className={alert ? 'flow' : ''} style={{ opacity: alert ? 1 : 0, transition: 'opacity .5s ease' }} /></g>
      <g className="mx-fade" style={{ opacity: alert ? 1 : 0 }}>
        <rect x="288" y="262" width="78" height="38" rx="6" style={{ fill: 'var(--fg)', stroke: 'var(--fg)' }} />
        <text x="327" y="278" className="mid sm inv b">{L('ALERT SENT', 'PERINGATAN')}</text>
        <text x="327" y="291" className="mid sm inv">{L('→ TEAM CHAT', '→ CHAT TIM')}</text>
        {alert && !reduce && (
          <rect x="288" y="262" width="78" height="38" rx="6" fill="none" style={{ stroke: 'var(--fg)' }} strokeWidth="1">
            <animate attributeName="opacity" values=".7;0" dur="1.8s" repeatCount="indefinite" />
            <animate attributeName="x" values="288;281" dur="1.8s" repeatCount="indefinite" />
            <animate attributeName="y" values="262;255" dur="1.8s" repeatCount="indefinite" />
            <animate attributeName="width" values="78;92" dur="1.8s" repeatCount="indefinite" />
            <animate attributeName="height" values="38;52" dur="1.8s" repeatCount="indefinite" />
          </rect>
        )}
      </g>

      <Side stage={stage} head={L('DATA TRACE', 'JEJAK DATA')} panels={panels} trace={trace} />
    </>
  )
}
