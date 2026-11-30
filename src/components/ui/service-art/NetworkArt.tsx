import { ink, tx, type SceneProps } from '../mechanism/shared'

/*
 * Network — survey a site, design a redundant topology, install it, configure + segment it,
 * then monitor: when a link drops, traffic re-routes over the redundant path.
 * Stage 0 survey · 1 design · 2 install · 3 configure/secure · 4 monitor + failover.
 */
const SW = [
  { x: 92, id: 'A' }, { x: 198, id: 'B' }, { x: 304, id: 'C' },
]
const DEV = [[74, 304], [110, 304], [180, 304], [216, 304], [268, 326], [340, 326]]
// every cable, as [path, kind]
const CABLES: string[] = [
  'M198 70 V94',            // internet → firewall
  'M198 118 V150',          // firewall → core
  'M178 172 C150 198 92 198 92 222',   // core → A
  'M198 172 V222',          // core → B
  'M218 172 C246 198 304 198 304 222', // core → C
  'M116 236 H174',          // A – B (redundant)
  'M222 236 H280',          // B – C (redundant)
  'M80 248 V298', 'M104 248 V298', 'M186 248 V298', 'M210 248 V298',
]
const FAIL = 4 // index of the core → C cable that drops in stage 4

export function NetworkArt({ stage, locale, reduce }: SceneProps) {
  const L = (en: string, id: string) => tx(locale, en, id)
  const solid = stage >= 2
  const live = stage >= 3
  const down = stage >= 4

  const panels = [
    [L('SITE SURVEY', 'SURVEI LOKASI'), L('▸ Rooms and floors mapped', '▸ Ruang dan lantai dipetakan'), L('▸ Signal samples taken', '▸ Sampel sinyal diambil'), L('▸ Cable routes noted', '▸ Jalur kabel dicatat'), L('▸ Growth needs recorded', '▸ Kebutuhan tumbuh dicatat')],
    [L('TOPOLOGY DESIGN', 'DESAIN TOPOLOGI'), L('▸ Core + access layers', '▸ Lapisan core + akses'), L('▸ Redundant paths planned', '▸ Jalur cadangan direncanakan'), L('▸ Capacity sized for growth', '▸ Kapasitas disiapkan untuk tumbuh'), L('▸ Bill of materials fixed', '▸ Daftar perangkat ditetapkan')],
    [L('INSTALLATION', 'INSTALASI'), L('▸ Racks mounted + labelled', '▸ Rak dipasang + diberi label'), L('▸ Cables run + tested', '▸ Kabel ditarik + diuji'), L('▸ Access points placed', '▸ Access point dipasang'), L('▸ As-built diagram drawn', '▸ Diagram as-built dibuat')],
    [L('CONFIGURE + SECURE', 'KONFIGURASI + AMANKAN'), L('▸ VLANs separate teams + guests', '▸ VLAN pisahkan tim + tamu'), L('▸ Firewall rules applied', '▸ Aturan firewall diterapkan'), L('▸ Wi-Fi roaming tuned', '▸ Roaming Wi-Fi disetel'), L('▸ Config backed up', '▸ Konfigurasi dicadangkan')],
    [L('MONITOR + SUPPORT', 'PANTAU + DUKUNGAN'), L('▸ Link health watched 24/7', '▸ Kesehatan link dipantau 24/7'), L('▸ Fault → traffic re-routed', '▸ Gangguan → lalu lintas dialihkan'), L('▸ Alert sent to on-call', '▸ Peringatan dikirim ke petugas'), L('▸ Monthly health report', '▸ Laporan kesehatan bulanan')],
  ]
  const trace = [
    L('SURVEY THE SITE', 'SURVEI LOKASI'), L('DESIGN THE TOPOLOGY', 'RANCANG TOPOLOGI'), L('INSTALL + CABLE', 'PASANG + KABEL'),
    L('CONFIGURE + SECURE', 'KONFIGURASI + AMANKAN'), L('MONITOR + SUPPORT', 'PANTAU + DUKUNGAN'),
  ]

  return (
    <>
      <rect x="16" y="16" width="364" height="334" rx="10" className="mx-panel" />

      {/* floor plan (survey) — fades back once the network is designed */}
      <g className="mx-fade" style={{ opacity: stage === 0 ? 0.9 : 0.1 }}>
        <path d="M30 34H366V338H30Z M30 150H150 M150 34V150 M250 150H366 M250 34V150 M30 250H120 M120 250V338 M250 250H366 M250 250V338" fill="none" style={{ stroke: ink(0.45) }} strokeWidth="1" strokeDasharray="4 4" />
      </g>
      {stage === 0 && [[60, 90], [200, 80], [320, 96], [70, 210], [200, 200], [320, 210], [70, 296], [320, 300]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="3" className="mx-pop" style={{ fill: 'var(--fg)', animationDelay: `${0.25 + i * 0.22}s` }} />
      ))}
      {stage === 0 && !reduce && (
        <g>
          <rect y="34" width="2" height="304" style={{ fill: 'var(--fg)', opacity: 0.7 }}>
            <animate attributeName="x" values="30;364;30" dur="4.6s" repeatCount="indefinite" />
          </rect>
        </g>
      )}

      {/* ghost cables (design) */}
      {stage >= 1 && CABLES.map((d, i) => (
        <path key={`g${i}`} d={d} fill="none" style={{ stroke: ink(0.35), opacity: solid ? 0 : 1 }} strokeWidth="1" strokeDasharray="3 4" className="mx-fade" />
      ))}
      {/* installed cables draw in */}
      {CABLES.map((d, i) => {
        const dropped = down && i === FAIL
        return (
          <path key={`s${i}`} d={d} pathLength={1} fill="none" className="mx-draw"
            style={{ stroke: dropped ? ink(0.3) : 'var(--fg)', strokeDasharray: dropped ? '0.02 0.03' : 1, strokeDashoffset: solid ? 0 : 1, opacity: solid ? (i > 5 ? 0.55 : 0.9) : 0, transitionDelay: `${i * 70}ms` }}
            strokeWidth="1.3" />
        )
      })}

      {/* internet */}
      <g className="mx-fade" style={{ opacity: stage >= 1 ? 1 : 0.2 }}>
        <path d="M178 62C170 62 168 50 176 48C178 38 192 36 197 43C203 38 216 42 215 50C224 50 224 62 214 62Z" style={{ fill: ink(0.06), stroke: 'var(--fg)' }} strokeWidth="1" />
        <text x="198" y="30" className="mid sm">{L('INTERNET', 'INTERNET')}</text>
      </g>

      {/* firewall */}
      <g className="mx-fade" style={{ opacity: stage >= 1 ? 1 : 0.2 }}>
        <rect x="172" y="94" width="52" height="24" rx="4" className="mx-fill" style={{ fill: live ? 'var(--fg)' : solid ? ink(0.1) : ink(0.03), stroke: 'var(--fg)' }} strokeWidth="1" strokeDasharray={solid ? undefined : '3 3'} />
        <text x="198" y="109" className={`mid sm b ${live ? 'inv' : ''}`}>{L('FIREWALL', 'FIREWALL')}</text>
      </g>

      {/* core */}
      <g className="mx-fade" style={{ opacity: stage >= 1 ? 1 : 0.2 }}>
        <rect x="158" y="150" width="80" height="22" rx="4" className="mx-fill" style={{ fill: solid ? ink(0.12) : ink(0.03), stroke: 'var(--fg)' }} strokeWidth="1" strokeDasharray={solid ? undefined : '3 3'} />
        <text x="198" y="164" className="mid sm b">{L('CORE SWITCH', 'SWITCH CORE')}</text>
      </g>

      {/* access switches + VLAN tags */}
      {SW.map((s, i) => (
        <g key={s.id} className="mx-fade" style={{ opacity: stage >= 1 ? 1 : 0.2 }}>
          <rect x={s.x - 24} y="222" width="48" height="26" rx="4" className="mx-fill" style={{ fill: solid ? ink(0.1) : ink(0.03), stroke: 'var(--fg)' }} strokeWidth="1" strokeDasharray={solid ? undefined : '3 3'} />
          <text x={s.x} y="238" className="mid sm">{L('ACCESS', 'AKSES')} {s.id}</text>
          <g className="mx-fade" style={{ opacity: live ? 1 : 0 }}>
            <rect x={s.x - 20} y="206" width="40" height="11" rx="5.5" fill="none" style={{ stroke: 'var(--fg)' }} strokeWidth="0.8" />
            <text x={s.x} y="214" className="mid sm b" style={{ fontSize: 6.5 }}>VLAN {10 * (i + 1)}</text>
          </g>
        </g>
      ))}

      {/* endpoints */}
      {DEV.map(([x, y], i) => (
        <g key={i} className="mx-fade" style={{ opacity: solid ? 1 : 0.15, transitionDelay: `${300 + i * 80}ms` }}>
          {i < 4
            ? <rect x={x - 7} y={y - 6} width="14" height="11" rx="2" style={{ fill: ink(0.08), stroke: ink(0.7) }} strokeWidth="1" />
            : <circle cx={x} cy={y} r="5" style={{ fill: ink(0.08), stroke: ink(0.7) }} strokeWidth="1" />}
        </g>
      ))}
      {/* wireless AP + rings */}
      <g className="mx-fade" style={{ opacity: solid ? 1 : 0.15 }}>
        <circle cx="304" cy="296" r="7" style={{ fill: live ? 'var(--fg)' : ink(0.08), stroke: 'var(--fg)' }} strokeWidth="1" className="mx-fill" />
        <path d="M304 248V289" fill="none" style={{ stroke: 'var(--fg)', opacity: 0.55 }} strokeWidth="1.2" />
        <text x="304" y="322" className="mid sm" style={{ opacity: 0.8 }}>{L('WI-FI AP', 'AP WI-FI')}</text>
      </g>
      {live && !reduce && [0, 1.1].map(d => (
        <circle key={d} cx="304" cy="296" fill="none" style={{ stroke: 'var(--fg)' }} strokeWidth="1">
          <animate attributeName="r" values="8;38" dur="2.2s" begin={`${d}s`} repeatCount="indefinite" />
          <animate attributeName="opacity" values=".7;0" dur="2.2s" begin={`${d}s`} repeatCount="indefinite" />
        </circle>
      ))}
      {live && reduce && <circle cx="304" cy="296" r="22" fill="none" style={{ stroke: ink(0.35) }} strokeWidth="1" strokeDasharray="3 4" />}

      {/* traffic packets */}
      {live && !reduce && !down && (
        <>
          {[
            ['M198 70 V94 M198 118 V150 M198 172 V222', 0],
            ['M198 172 C150 198 92 198 92 222 V298', 0.6],
            ['M216 172 C246 198 304 198 304 222 V290', 1.2],
          ].map(([p, b], i) => (
            <circle key={i} r="2.8" style={{ fill: 'var(--fg)' }}>
              <animateMotion dur="2.4s" begin={`${b}s`} repeatCount="indefinite" path={String(p).replace(/ M/g, ' L').replace(/^M/, 'M')} />
            </circle>
          ))}
        </>
      )}
      {down && !reduce && (
        <>
          {/* rerouted: core → B → C over the redundant link */}
          {[0, 0.8, 1.6].map(b => (
            <circle key={b} r="2.8" style={{ fill: 'var(--fg)' }}>
              <animateMotion dur="2.4s" begin={`${b}s`} repeatCount="indefinite" path="M198 172 V236 H280 H304 V290" />
            </circle>
          ))}
        </>
      )}
      {/* failure marker */}
      <g className="mx-fade" style={{ opacity: down ? 1 : 0 }}>
        <g transform="translate(268 189)">
          <circle r="7" style={{ fill: 'var(--fg)' }} />
          <text y="3" className="mid inv b sm">×</text>
        </g>
        <text x="296" y="186" className="sm">{L('LINK DOWN', 'LINK PUTUS')}</text>
        <path d="M222 236H280" fill="none" style={{ stroke: 'var(--fg)' }} strokeWidth="2.4" />
      </g>
      <text x="198" y="344" className="mid sm" style={{ opacity: down ? 1 : 0, transition: 'opacity .5s' }}>{L('TRAFFIC RE-ROUTED · NO USER IMPACT', 'LALU LINTAS DIALIHKAN · PENGGUNA TIDAK TERDAMPAK')}</text>

      {/* right: stage detail */}
      <rect x="392" y="16" width="232" height="176" rx="10" className="mx-panel" />
      {panels.map((rows, i) => (
        <g key={i} className="mx-fade" style={{ opacity: stage === i ? 1 : 0 }}>
          <text x="404" y="36" className="b">{rows[0]}</text>
          {rows.slice(1).map((r, j) => <text key={j} x="404" y={68 + j * 26}>{r}</text>)}
        </g>
      ))}
      <line x1="404" y1="46" x2="612" y2="46" style={{ stroke: ink(0.22) }} strokeWidth="1" />
      {/* latency sparkline (monitor) */}
      <g className="mx-fade" style={{ opacity: stage >= 3 ? 1 : 0 }}>
        <path d="M404 178 L424 174 L444 177 L464 170 L484 175 L504 172 L524 176 L544 171 L564 174 L584 170 L604 173" fill="none" style={{ stroke: 'var(--fg)' }} strokeWidth="1.2" />
      </g>

      {/* right: trace */}
      <rect x="392" y="204" width="232" height="146" rx="10" className="mx-panel" />
      <text x="404" y="223">{L('PROJECT TRACE', 'JEJAK PROYEK')}</text>
      {trace.map((row, i) => (
        <g key={row} className="mx-fade" style={{ opacity: stage >= i ? 1 : 0.15 }}>
          <rect x="404" y={231 + i * 23} width="208" height="19" rx="4" style={{ fill: stage === i ? ink(0.12) : ink(0.04) }} />
          <text x="414" y={244 + i * 23} className={stage === i ? 'b' : ''}>{`0${i + 1}  ${stage === i ? '▸ ' : ''}${row}`}</text>
        </g>
      ))}
    </>
  )
}
