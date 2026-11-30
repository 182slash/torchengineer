import { ink, tx, type SceneProps } from '../mechanism/shared'
import { SidePanels } from './parts'

/* OSINT — a tip is scoped, public sources fan out, connections are mapped, every claim is verified, a sourced brief is written. */
const SRC = [['NEWS', 'BERITA'], ['REGISTRY', 'REGISTRI'], ['PUBLIC DOCS', 'DOK. PUBLIK'], ['MAPS', 'PETA'], ['ARCHIVES', 'ARSIP']]
const GRAPH: [number, number, string, string][] = [[300, 72, 'ORG', 'ORG'], [348, 146, 'DOMAIN', 'DOMAIN'], [296, 214, 'PLACE', 'LOKASI'], [346, 290, 'FILING', 'BERKAS']]
const EDGES: [number, number][] = [[0, 1], [1, 2], [2, 3], [0, 2]]
const WEAK = 3 // unverifiable link, dropped at the verify stage

export function OsintArt({ stage, locale, reduce }: SceneProps) {
  const L = (en: string, id: string) => tx(locale, en, id)
  const fan = stage >= 1, mapped = stage >= 2, verified = stage >= 3, report = stage >= 4

  const panels = [
    [L('SCOPE THE TIP', 'LINGKUPKAN INFORMASI'), L('▸ Define the question to answer', '▸ Rumuskan pertanyaan inti'), L('▸ Confirm the lawful basis', '▸ Pastikan dasar hukum yang sah'), L('▸ Public information only', '▸ Hanya informasi publik'), L('▸ Set limits + ethics rules', '▸ Tetapkan batas + aturan etika')],
    [L('GATHER PUBLIC SOURCES', 'KUMPULKAN SUMBER PUBLIK'), L('▸ News, registries, filings', '▸ Berita, registri, berkas'), L('▸ Archives + public records', '▸ Arsip + catatan publik'), L('▸ Every source logged', '▸ Setiap sumber dicatat'), L('▸ Snapshots kept as evidence', '▸ Tangkapan layar disimpan')],
    [L('MAP CONNECTIONS', 'PETAKAN HUBUNGAN'), L('▸ Entities become nodes', '▸ Entitas menjadi simpul'), L('▸ Links drawn with sources', '▸ Hubungan digambar + sumber'), L('▸ Patterns + gaps spotted', '▸ Pola + celah ditemukan'), L('▸ Graph reviewed by analyst', '▸ Grafik ditinjau analis')],
    [L('VERIFY', 'VERIFIKASI'), L('▸ Two independent sources', '▸ Dua sumber independen'), L('▸ Confidence rated per claim', '▸ Keyakinan dinilai per klaim'), L('▸ Weak links removed', '▸ Hubungan lemah dibuang'), L('▸ Human analyst signs off', '▸ Analis manusia menyetujui')],
    [L('REPORT', 'LAPORKAN'), L('▸ Clear, source-backed brief', '▸ Ringkasan jelas + bersumber'), L('▸ Confidence + limits stated', '▸ Keyakinan + batas dinyatakan'), L('▸ Leads to follow up', '▸ Lead untuk ditindaklanjuti'), L('▸ Delivered securely', '▸ Dikirim dengan aman')],
  ]
  const trace = [L('SCOPE THE TIP', 'LINGKUPKAN'), L('GATHER PUBLIC SOURCES', 'KUMPULKAN SUMBER'), L('MAP CONNECTIONS', 'PETAKAN HUBUNGAN'), L('VERIFY EVERY CLAIM', 'VERIFIKASI KLAIM'), L('SOURCED REPORT', 'LAPORAN BERSUMBER')]

  return (
    <>
      <rect x="16" y="16" width="364" height="334" rx="10" className="mx-panel" />

      {/* seed */}
      <g>
        <circle cx="72" cy="188" r="24" className="mx-fill" style={{ fill: stage === 0 ? 'var(--fg)' : ink(0.1), stroke: 'var(--fg)' }} strokeWidth="1.2" />
        <text x="72" y="191" className={`mid b ${stage === 0 ? 'inv' : ''}`}>{L('TIP', 'TIP')}</text>
        {stage === 0 && !reduce && [0, 1].map(d => (
          <circle key={d} cx="72" cy="188" fill="none" style={{ stroke: 'var(--fg)' }} strokeWidth="1">
            <animate attributeName="r" values="24;54" dur="2.4s" begin={`${d * 1.2}s`} repeatCount="indefinite" />
            <animate attributeName="opacity" values=".7;0" dur="2.4s" begin={`${d * 1.2}s`} repeatCount="indefinite" />
          </circle>
        ))}
        <text x="72" y="228" className="mid sm">{L('LAWFUL BASIS', 'DASAR HUKUM')}</text>
        {/* scope checklist */}
        <g className="mx-fade" style={{ opacity: stage === 0 ? 1 : 0 }}>
          {[[L('THE QUESTION', 'PERTANYAAN INTI')], [L('PUBLIC DATA ONLY', 'HANYA DATA PUBLIK')], [L('ETHICS + LIMITS', 'ETIKA + BATAS')]].map(([t], i) => (
            <g key={i}>
              <path d={`M100 188 C128 188 126 ${96 + i * 92} 160 ${96 + i * 92}`} fill="none" style={{ stroke: ink(0.4) }} strokeWidth="1" strokeDasharray="3 4" />
              <rect x="160" y={82 + i * 92} width="150" height="28" rx="14" className="mx-pop" style={{ fill: ink(0.06), stroke: 'var(--fg)', animationDelay: `${0.3 + i * 0.3}s` }} strokeWidth="1" />
              <path d={`M174 ${96 + i * 92} L178 ${100 + i * 92} L185 ${92 + i * 92}`} fill="none" style={{ stroke: 'var(--fg)' }} strokeWidth="1.3" strokeLinecap="round" />
              <text x="194" y={99 + i * 92}>{t}</text>
            </g>
          ))}
        </g>
      </g>

      {/* sources fan out */}
      {SRC.map(([en, id], i) => {
        const y = 52 + i * 62
        return (
          <g key={en} className="mx-fade" style={{ opacity: fan ? (report ? 0.3 : 1) : 0, transitionDelay: `${i * 90}ms` }}>
            <path d={`M96 188 C122 188 108 ${y + 13} 142 ${y + 13}`} fill="none" className={fan && !report ? 'ivss-wire' : ''} style={{ stroke: ink(0.4) }} strokeWidth="1" strokeDasharray="3 4" />
            <rect x="142" y={y} width="76" height="26" rx="4" style={{ fill: ink(0.06), stroke: ink(0.6) }} strokeWidth="1" />
            <text x="180" y={y + 16} className="mid sm">{L(en, id)}</text>
            {fan && !reduce && stage <= 2 && (
              <circle r="2.4" style={{ fill: 'var(--fg)' }}>
                <animateMotion dur="2.2s" begin={`${i * 0.4}s`} repeatCount="indefinite" path={`M218 ${y + 13} ${mapped ? `L${GRAPH[i % 4][0] - 22} ${GRAPH[i % 4][1]}` : 'H236'}`} />
              </circle>
            )}
          </g>
        )
      })}

      {/* entity graph */}
      <g className="mx-fade" style={{ opacity: mapped && !report ? 1 : report ? 0.15 : 0 }}>
        {EDGES.map(([a, b], i) => {
          const drop = verified && i === WEAK
          return (
            <path key={i} d={`M${GRAPH[a][0]} ${GRAPH[a][1]} L${GRAPH[b][0]} ${GRAPH[b][1]}`} pathLength={1} fill="none" className="mx-draw"
              style={{ stroke: 'var(--fg)', strokeDasharray: drop || !verified ? '3 4' : 1, strokeDashoffset: mapped ? 0 : 1, opacity: drop ? 0.12 : verified ? 0.9 : 0.5, transitionDelay: `${i * 200}ms` }} strokeWidth="1.2" />
          )
        })}
        {GRAPH.map(([x, y, en, id], i) => (
          <g key={i}>
            <circle cx={x} cy={y} r="17" className="mx-fill mx-pop" style={{ fill: verified ? 'var(--fg)' : ink(0.08), stroke: 'var(--fg)', animationDelay: `${i * 0.2}s` }} strokeWidth="1" />
            <text x={x} y={y + 3} className={`mid sm ${verified ? 'inv b' : ''}`} style={{ fontSize: 6.5 }}>{L(en, id)}</text>
          </g>
        ))}
        {verified && <text x="262" y="338" className="mid sm b">{L('1 UNVERIFIED LINK DROPPED', '1 HUBUNGAN TAK TERVERIFIKASI DIBUANG')}</text>}
      </g>

      {/* report */}
      <g className="mx-mv" style={{ transform: `translate(${report ? 0 : 40}px,0px)`, opacity: report ? 1 : 0 }}>
        <rect x="244" y="92" width="122" height="170" rx="6" style={{ fill: 'var(--fg)' }} />
        <text x="256" y="112" className="inv b">{L('BRIEF', 'RINGKASAN')}</text>
        {[0, 1, 2, 3].map(i => <path key={i} d={`M256 ${128 + i * 14}H${340 - (i % 2) * 24}`} style={{ stroke: 'var(--bg)', opacity: 0.55 }} strokeWidth="2" strokeLinecap="round" />)}
        <text x="256" y="200" className="inv sm">[1] [2] [3]</text>
        <rect x="256" y="216" width="98" height="16" rx="8" fill="none" style={{ stroke: 'var(--bg)' }} strokeWidth="1" />
        <text x="305" y="227" className="mid inv sm">{L('CONFIDENCE: HIGH', 'KEYAKINAN: TINGGI')}</text>
        <text x="256" y="250" className="inv sm">{L('ANALYST REVIEWED ✓', 'DITINJAU ANALIS ✓')}</text>
      </g>

      <SidePanels stage={stage} panels={panels} trace={trace} traceTitle={L('INVESTIGATION TRACE', 'JEJAK INVESTIGASI')} />
    </>
  )
}
