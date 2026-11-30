import { ink, smooth, tx, type SceneProps } from '../mechanism/shared'

/*
 * SEO — crawl a site and flag what blocks search engines, group real search phrases by intent,
 * rewrite a result snippet, earn trust (content, local profile, mentions), then measure the curve.
 * Stage 0 audit · 1 intent · 2 on-page · 3 trust + local · 4 measure.
 */
const NODES = [
  { x: 198, y: 64, d: 0, p: -1 },
  { x: 84, y: 132, d: 1, p: 0 }, { x: 198, y: 132, d: 1, p: 0 }, { x: 312, y: 132, d: 1, p: 0 },
  { x: 54, y: 200, d: 2, p: 1 }, { x: 114, y: 200, d: 2, p: 1 }, { x: 174, y: 200, d: 2, p: 2 },
  { x: 222, y: 200, d: 2, p: 2 }, { x: 282, y: 200, d: 2, p: 3 }, { x: 342, y: 200, d: 2, p: 3 },
]
const BROKEN = [5, 8]
const CL = [{ x: 96, y: 124 }, { x: 290, y: 124 }, { x: 193, y: 238 }]
const OFF = [[-20, -12], [8, -22], [24, 4], [-4, 18], [-26, 12], [6, 0]]
const sc = (i: number): [number, number] => [40 + ((i * 97) % 300), 70 + ((i * 53) % 250)]
const CURVE: [number, number][] = [[44, 214], [84, 208], [124, 212], [164, 196], [204, 176], [244, 150], [284, 126], [324, 100], [356, 84]]
const CURVE_D = smooth(CURVE)
const SAT = [-90, -18, 54, 126, 198].map(a => [198 + 128 * Math.cos((a * Math.PI) / 180), 186 + 94 * Math.sin((a * Math.PI) / 180)] as [number, number])

export function SeoArt({ stage, locale, reduce }: SceneProps) {
  const L = (en: string, id: string) => tx(locale, en, id)

  const hdr = [L('01 CRAWL', '01 RAYAP'), L('02 INTENT', '02 MAKSUD'), L('03 ON-PAGE', '03 HALAMAN'), L('04 TRUST', '04 KEPERCAYAAN'), L('05 RESULTS', '05 HASIL')]
  const panels = [
    [L('SITE AUDIT', 'AUDIT SITUS'), L('▸ Every page crawled', '▸ Setiap halaman dirayapi'), L('▸ Broken links + redirects found', '▸ Tautan rusak + redirect dicari'), L('▸ Speed + mobile checked', '▸ Kecepatan + mobile diperiksa'), L('▸ Fixes ranked by impact', '▸ Perbaikan diurut dampak')],
    [L('SEARCH INTENT', 'MAKSUD PENCARIAN'), L('▸ Real phrases collected', '▸ Frasa nyata dikumpulkan'), L('▸ Grouped by what people want', '▸ Dikelompokkan menurut tujuan'), L('▸ Each group → one page', '▸ Tiap kelompok → satu halaman'), L('▸ Content gaps listed', '▸ Celah konten didaftar')],
    [L('ON-PAGE', 'OPTIMASI HALAMAN'), L('▸ Titles + meta rewritten', '▸ Judul + deskripsi diperbaiki'), L('▸ Headings and links tidied', '▸ Heading dan tautan dirapikan'), L('▸ Structured data added', '▸ Data terstruktur ditambahkan'), L('▸ Load time trimmed', '▸ Waktu muat dipangkas')],
    [L('TRUST + LOCAL', 'KEPERCAYAAN + LOKAL'), L('▸ Useful content published', '▸ Konten berguna diterbitkan'), L('▸ Business Profile optimised', '▸ Business Profile dioptimalkan'), L('▸ Reviews answered', '▸ Ulasan dibalas'), L('▸ Genuine mentions earned', '▸ Sebutan wajar diperoleh')],
    [L('MEASUREMENT', 'PENGUKURAN'), L('▸ Visits tracked by source', '▸ Kunjungan dilacak per sumber'), L('▸ Enquiries + calls counted', '▸ Permintaan + telepon dihitung'), L('▸ What worked, what did not', '▸ Yang berhasil dan tidak'), L('▸ Plan adjusted monthly', '▸ Rencana disesuaikan tiap bulan')],
  ]
  const trace = [L('CRAWL + AUDIT', 'RAYAPI + AUDIT'), L('MAP SEARCH INTENT', 'PETAKAN MAKSUD CARI'), L('OPTIMISE PAGES', 'OPTIMASI HALAMAN'), L('EARN TRUST', 'BANGUN KEPERCAYAAN'), L('MEASURE RESULTS', 'UKUR HASIL')]
  const intents = [
    [L('BUY', 'BELI'), L('→ /services/', '→ /layanan/')],
    [L('COMPARE', 'BANDINGKAN'), L('→ /pricing/', '→ /harga/')],
    [L('LEARN', 'PELAJARI'), L('→ /guide/', '→ /panduan/')],
  ]
  const sats = [L('ARTICLES', 'ARTIKEL'), L('MENTIONS', 'SEBUTAN'), L('REVIEWS', 'ULASAN'), L('PROFILE', 'PROFIL'), L('DIRECTORY', 'DIREKTORI')]
  const kpi = [L('VISITS', 'KUNJUNGAN'), L('ENQUIRIES', 'PERMINTAAN'), L('CALLS', 'TELEPON')]
  const edge = (n: (typeof NODES)[number]) => {
    const p = NODES[n.p]
    const my = (p.y + n.y) / 2
    return `M${p.x} ${p.y + 9} V${my} H${n.x} V${n.y - 9}`
  }

  return (
    <>
      <rect x="16" y="16" width="364" height="334" rx="10" className="mx-panel" />
      {hdr.map((h, i) => (
        <text key={i} x="30" y="36" className="b mx-fade" style={{ opacity: stage === i ? 1 : 0 }}>{h}</text>
      ))}

      {/* 0 · site tree + crawl */}
      <g className="mx-fade" style={{ opacity: stage === 0 ? 1 : stage < 3 ? 0.08 : 0 }}>
        {NODES.slice(1).map((n, i) => (
          <path key={i} d={edge(n)} fill="none" style={{ stroke: ink(0.4) }} strokeWidth="1" />
        ))}
        {NODES.map((n, i) => {
          const w = i === 0 ? 46 : 30
          const bad = BROKEN.includes(i)
          return (
            <g key={i}>
              <rect x={n.x - w / 2} y={n.y - 9} width={w} height="18" rx="4" className={`mx-fill ${stage === 0 ? 'mx-pop' : ''}`}
                style={{ fill: bad && stage === 0 ? ink(0.02) : ink(i === 0 ? 0.16 : 0.08), stroke: bad && stage === 0 ? 'var(--fg)' : ink(0.7), animationDelay: `${n.d * 0.55}s` }}
                strokeWidth="1" strokeDasharray={bad && stage === 0 ? '2 2' : undefined} />
              {i === 0 && <text x={n.x} y={n.y + 3} className="mid sm b">HOME</text>}
            </g>
          )
        })}
        {stage === 0 && BROKEN.map((i, k) => (
          <g key={i} className="mx-pop" style={{ animationDelay: `${1.5 + k * 0.5}s` }}>
            <circle cx={NODES[i].x + 14} cy={NODES[i].y - 10} r="6.5" style={{ fill: 'var(--fg)' }} />
            <text x={NODES[i].x + 14} y={NODES[i].y - 7} className="mid inv b sm">!</text>
          </g>
        ))}
        <text x="198" y="300" className="mid sm">{L('10 PAGES CRAWLED · 2 ISSUES FOUND', '10 HALAMAN DIRAYAPI · 2 MASALAH')}</text>
      </g>
      {stage === 0 && !reduce && (
        <>
          <rect x="30" y="44" width="336" height="1.5" style={{ fill: 'var(--fg)', opacity: 0.8 }}>
            <animate attributeName="y" values="44;236;44" dur="4.2s" repeatCount="indefinite" />
          </rect>
          <rect x="30" y="28" width="336" height="16" style={{ fill: ink(0.08) }}>
            <animate attributeName="y" values="28;220;28" dur="4.2s" repeatCount="indefinite" />
          </rect>
        </>
      )}

      {/* 1 · intent clusters */}
      <g className="mx-fade" style={{ opacity: stage === 1 ? 1 : 0 }}>
        <rect x="118" y="40" width="160" height="20" rx="10" fill="none" style={{ stroke: ink(0.6) }} strokeWidth="1" />
        <circle cx="132" cy="50" r="3.2" fill="none" style={{ stroke: 'var(--fg)' }} strokeWidth="1" />
        <path d="M134.5 52.5L138 56" style={{ stroke: 'var(--fg)' }} strokeWidth="1" />
        <text x="146" y="53" className="sm">{L('laptop repair near me', 'servis laptop terdekat')}</text>
        {!reduce && <rect x="258" y="45" width="1" height="10" style={{ fill: 'var(--fg)' }}><animate attributeName="opacity" values="1;0;1" dur="1s" repeatCount="indefinite" /></rect>}
        {CL.map((c, i) => (
          <g key={i}>
            <circle cx={c.x} cy={c.y} r="40" fill="none" style={{ stroke: 'var(--fg)', opacity: 0.55 }} strokeWidth="1" strokeDasharray="3 5">
              {!reduce && <animateTransform attributeName="transform" type="rotate" from={`0 ${c.x} ${c.y}`} to={`360 ${c.x} ${c.y}`} dur={`${16 + i * 3}s`} repeatCount="indefinite" />}
            </circle>
            <text x={c.x} y={c.y + 56} className="mid b">{intents[i][0]}</text>
            <text x={c.x} y={c.y + 68} className="mid sm">{intents[i][1]}</text>
          </g>
        ))}
      </g>
      {CL.flatMap((c, i) => OFF.map((o, j) => {
        const [sx, sy] = sc(i * 6 + j)
        const x = c.x + o[0], y = c.y + o[1]
        return (
          <circle key={`${i}-${j}`} cx={x} cy={y} r="3" className="mx-mv"
            style={{ fill: 'var(--fg)', opacity: stage === 1 ? 0.85 : stage === 0 ? 0 : 0.1, transform: stage === 0 ? `translate(${sx - x}px,${sy - y}px)` : 'translate(0px,0px)', transitionDelay: `${(i * 6 + j) * 30}ms` }} />
        )
      }))}

      {/* 2 · result snippet being rewritten */}
      <g className="mx-fade" style={{ opacity: stage === 2 ? 1 : 0 }}>
        <rect x="50" y="76" width="280" height="118" rx="8" style={{ fill: ink(0.05), stroke: 'var(--fg)' }} strokeWidth="1" />
        <circle cx="64" cy="94" r="5" style={{ fill: ink(0.2), stroke: ink(0.6) }} strokeWidth="1" />
        <text x="76" y="97" className="sm">example.com › {L('services', 'layanan')}</text>
        {stage === 2 && (
          <>
            <text x="62" y="124" className="b" style={{ fontSize: 10 }} opacity={reduce ? 0 : 1}>
              {L('Home | Page 1', 'Beranda | Halaman 1')}
              {!reduce && <animate attributeName="opacity" values="1;1;0;0" keyTimes="0;.35;.5;1" dur="2.6s" fill="freeze" />}
            </text>
            <text x="62" y="124" className="b" style={{ fontSize: 10 }} opacity={reduce ? 1 : 0}>
              {L('Laptop repair service in Bandung', 'Jasa servis laptop di Bandung')}
              {!reduce && <animate attributeName="opacity" values="0;0;1;1" keyTimes="0;.35;.5;1" dur="2.6s" fill="freeze" />}
            </text>
            <text x="62" y="146" className="sm" opacity={reduce ? 0 : 1}>
              {L('Welcome to our website. Lorem ipsum…', 'Selamat datang di situs kami. Lorem ipsum…')}
              {!reduce && <animate attributeName="opacity" values="1;1;0;0" keyTimes="0;.45;.6;1" dur="2.6s" fill="freeze" />}
            </text>
            <text x="62" y="146" className="sm" opacity={reduce ? 1 : 0}>
              {L('Diagnosis and repair for laptops and phones.', 'Diagnosis dan perbaikan laptop dan ponsel.')}
              {!reduce && <animate attributeName="opacity" values="0;0;1;1" keyTimes="0;.45;.6;1" dur="2.6s" fill="freeze" />}
            </text>
          </>
        )}
        <rect x="62" y="158" width="150" height="4" rx="2" style={{ fill: ink(0.14) }} />
        <rect x="62" y="170" width="100" height="4" rx="2" style={{ fill: ink(0.14) }} />
        {[L('TITLE ✓', 'JUDUL ✓'), L('META ✓', 'META ✓'), L('SCHEMA ✓', 'SKEMA ✓')].map((c, i) => (
          <g key={i} className={stage === 2 ? 'mx-pop' : ''} style={{ animationDelay: `${1.4 + i * 0.4}s` }}>
            <rect x={50 + i * 96} y="208" width="88" height="18" rx="9" fill="none" style={{ stroke: 'var(--fg)' }} strokeWidth="1" />
            <text x={94 + i * 96} y="220" className="mid sm b">{c}</text>
          </g>
        ))}
        <text x="50" y="262" className="sm">{L('LOAD TIME', 'WAKTU MUAT')}</text>
        <rect x="130" y="256" width="200" height="6" rx="3" style={{ fill: ink(0.14) }} />
        <rect x="130" y="256" width={reduce ? 70 : 200} height="6" rx="3" style={{ fill: 'var(--fg)' }}>
          {stage === 2 && !reduce && <animate attributeName="width" values="200;200;70;70" keyTimes="0;.25;.7;1" dur="2.8s" fill="freeze" />}
        </rect>
      </g>

      {/* 3 · authority + local */}
      <g className="mx-fade" style={{ opacity: stage === 3 ? 1 : 0 }}>
        <g className="ivss-wire">
          {SAT.map(([x, y], i) => <path key={i} className={stage === 3 ? 'flow' : ''} d={`M${x.toFixed(1)} ${y.toFixed(1)} L198 186`} />)}
        </g>
        {stage === 3 && !reduce && SAT.map(([x, y], i) => (
          <circle key={i} r="2.6" style={{ fill: 'var(--fg)' }}>
            <animateMotion dur="2.4s" begin={`${i * 0.45}s`} repeatCount="indefinite" path={`M${x.toFixed(1)} ${y.toFixed(1)} L198 186`} />
          </circle>
        ))}
        {!reduce && [0, 1.2].map(b => (
          <circle key={b} cx="198" cy="186" fill="none" style={{ stroke: 'var(--fg)' }} strokeWidth="1">
            <animate attributeName="r" values="24;62" dur="2.4s" begin={`${b}s`} repeatCount="indefinite" />
            <animate attributeName="opacity" values=".6;0" dur="2.4s" begin={`${b}s`} repeatCount="indefinite" />
          </circle>
        ))}
        <circle cx="198" cy="186" r="22" style={{ fill: 'var(--fg)' }} />
        <text x="198" y="189" className="mid inv b sm">{L('YOUR SITE', 'SITUS ANDA')}</text>
        {SAT.map(([x, y], i) => (
          <g key={i} className={stage === 3 ? 'mx-pop' : ''} style={{ animationDelay: `${i * 0.25}s` }}>
            <circle cx={x} cy={y} r="11" style={{ fill: ink(0.08), stroke: 'var(--fg)' }} strokeWidth="1" />
            {i === 3
              ? <path d={`M${x} ${y + 5}C${x - 6} ${y - 1} ${x - 4} ${y - 6} ${x} ${y - 6}C${x + 4} ${y - 6} ${x + 6} ${y - 1} ${x} ${y + 5}Z`} fill="none" style={{ stroke: 'var(--fg)' }} strokeWidth="1" />
              : <circle cx={x} cy={y} r="2.4" style={{ fill: 'var(--fg)' }} />}
            <text x={x} y={i === 0 ? y - 18 : y + 24} className="mid sm">{sats[i]}</text>
          </g>
        ))}
      </g>

      {/* 4 · measurement */}
      <g className="mx-fade" style={{ opacity: stage === 4 ? 1 : 0 }}>
        {[100, 150, 200].map(y => <line key={y} x1="44" y1={y} x2="356" y2={y} style={{ stroke: ink(0.12) }} strokeWidth="1" strokeDasharray="2 4" />)}
        <path d="M44 64V236H356" fill="none" style={{ stroke: ink(0.55) }} strokeWidth="1" />
        {[[124, L('FIXES', 'PERBAIKAN')], [204, L('CONTENT', 'KONTEN')], [284, L('LOCAL', 'LOKAL')]].map(([x, t]) => (
          <g key={String(x)}>
            <line x1={x as number} y1="70" x2={x as number} y2="236" style={{ stroke: ink(0.35) }} strokeWidth="1" strokeDasharray="3 3" />
            <text x={x as number} y="64" className="mid sm">{t}</text>
          </g>
        ))}
        <path d={`${CURVE_D} L356 236 L44 236 Z`} className="mx-fade" style={{ fill: ink(0.07), opacity: stage === 4 ? 1 : 0, transitionDelay: '.6s' }} />
        <path d={CURVE_D} pathLength={1} fill="none" className="mx-draw" style={{ stroke: 'var(--fg)', strokeDasharray: 1, strokeDashoffset: stage === 4 ? 0 : 1 }} strokeWidth="1.6" />
        <circle cx="356" cy="84" r="3.4" style={{ fill: 'var(--fg)' }}>
          {!reduce && <animate attributeName="r" values="3;7;3" dur="1.8s" repeatCount="indefinite" />}
        </circle>
        <text x="44" y="252" className="sm">{L('ORGANIC VISITS + ENQUIRIES · SIMULATED', 'KUNJUNGAN ORGANIK + PERMINTAAN · SIMULASI')}</text>
        {kpi.map((k, i) => {
          const x = 44 + i * 108
          const pts: [number, number][] = [[x + 10, 316], [x + 30, 312 - i * 2], [x + 50, 314 - i * 3], [x + 70, 304 - i * 2], [x + 88, 298 - i * 2]]
          return (
            <g key={i}>
              <rect x={x} y="266" width="96" height="62" rx="8" style={{ fill: ink(0.04), stroke: ink(0.4) }} strokeWidth="1" />
              <text x={x + 10} y="283" className="sm">{k}</text>
              <text x={x + 82} y="283" className="mid sm b">▲</text>
              <path d={smooth(pts)} pathLength={1} fill="none" className="mx-draw" style={{ stroke: 'var(--fg)', strokeDasharray: 1, strokeDashoffset: stage === 4 ? 0 : 1, transitionDelay: `${0.5 + i * 0.25}s` }} strokeWidth="1.3" />
            </g>
          )
        })}
      </g>

      {/* right: stage detail */}
      <rect x="392" y="16" width="232" height="176" rx="10" className="mx-panel" />
      {panels.map((rows, i) => (
        <g key={i} className="mx-fade" style={{ opacity: stage === i ? 1 : 0 }}>
          <text x="404" y="36" className="b">{rows[0]}</text>
          {rows.slice(1).map((r, j) => <text key={j} x="404" y={68 + j * 26}>{r}</text>)}
        </g>
      ))}
      <line x1="404" y1="46" x2="612" y2="46" style={{ stroke: ink(0.22) }} strokeWidth="1" />
      {[0, 1, 2, 3, 4].map(i => (
        <rect key={i} x={404 + i * 42} y="176" width="36" height="3" rx="1.5" className="mx-fill" style={{ fill: i <= stage ? 'var(--fg)' : ink(0.14) }} />
      ))}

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
