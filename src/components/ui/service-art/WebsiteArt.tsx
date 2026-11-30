import { ink, tx, type SceneProps } from '../mechanism/shared'
import { SidePanels } from './parts'

/* Website — sitemap → layout + type → one page across three screens → speed tuned → live. */
const KIDS = [44, 114, 184, 254]

export function WebsiteArt({ stage, locale, reduce }: SceneProps) {
  const L = (en: string, id: string) => tx(locale, en, id)
  const designed = stage >= 1, built = stage >= 2, tuned = stage >= 3, live = stage >= 4

  const panels = [
    [L('PLAN', 'RENCANAKAN'), L('▸ Goals + the visitor journey', '▸ Tujuan + perjalanan pengunjung'), L('▸ Sitemap + page list', '▸ Peta situs + daftar halaman'), L('▸ Content gathered', '▸ Konten dikumpulkan'), L('▸ Keywords + calls to action', '▸ Kata kunci + ajakan bertindak')],
    [L('DESIGN', 'DESAIN'), L('▸ Layout + visual identity', '▸ Tata letak + identitas visual'), L('▸ Type, colour, spacing', '▸ Huruf, warna, jarak'), L('▸ Mobile screens first', '▸ Layar seluler lebih dulu'), L('▸ Your sign-off on the look', '▸ Persetujuan Anda atas tampilan')],
    [L('BUILD', 'BANGUN'), L('▸ Responsive, accessible pages', '▸ Halaman responsif + aksesibel'), L('▸ Editable content system', '▸ Sistem konten yang bisa diedit'), L('▸ Forms + integrations wired', '▸ Formulir + integrasi tersambung'), L('▸ Tested on real devices', '▸ Diuji di perangkat nyata')],
    [L('OPTIMISE', 'OPTIMALKAN'), L('▸ Images compressed + lazy-loaded', '▸ Gambar dikompres + lazy-load'), L('▸ Core Web Vitals checked', '▸ Core Web Vitals diperiksa'), L('▸ Meta tags + structured data', '▸ Meta tag + data terstruktur'), L('▸ Accessibility pass', '▸ Pemeriksaan aksesibilitas')],
    [L('LAUNCH', 'LUNCURKAN'), L('▸ Domain, SSL + hosting live', '▸ Domain, SSL + hosting aktif'), L('▸ Analytics + search console', '▸ Analytics + search console'), L('▸ Backups + uptime checks', '▸ Cadangan + cek uptime'), L('▸ Training + ongoing support', '▸ Pelatihan + dukungan lanjutan')],
  ]
  const trace = [L('PLAN THE SITE', 'RENCANAKAN SITUS'), L('DESIGN THE LOOK', 'DESAIN TAMPILAN'), L('BUILD RESPONSIVE', 'BANGUN RESPONSIF'), L('OPTIMISE SPEED', 'OPTIMALKAN KECEPATAN'), L('LAUNCH + SUPPORT', 'LUNCUR + DUKUNGAN')]

  const block = (x: number, y: number, w: number, h: number, i: number) => (
    <rect key={`${x}${y}`} x={x} y={y} width={w} height={h} rx="2" className="mx-fill" style={{ fill: built ? ink(0.1) : 'transparent', stroke: ink(built ? 0.5 : 0.35), transitionDelay: `${i * 80}ms` }} strokeWidth="1" strokeDasharray={built ? undefined : '3 3'} />
  )

  return (
    <>
      <rect x="16" y="16" width="364" height="334" rx="10" className="mx-panel" />

      {/* sitemap */}
      <g className="mx-fade" style={{ opacity: stage === 0 ? 1 : 0.25 }}>
        <rect x="152" y="32" width="64" height="18" rx="4" className="mx-pop" style={{ fill: ink(0.1), stroke: 'var(--fg)' }} strokeWidth="1" />
        <text x="184" y="44" className="mid sm b">HOME</text>
        {KIDS.map((x, i) => (
          <g key={x}>
            <path d={`M184 50 V62 H${x + 28} V74`} pathLength={1} fill="none" className="mx-draw" style={{ stroke: ink(0.5), strokeDasharray: 1, strokeDashoffset: 0 }} strokeWidth="1" />
            <rect x={x} y="74" width="56" height="16" rx="3" className="mx-pop" style={{ fill: ink(0.05), stroke: ink(0.55), animationDelay: `${0.2 + i * 0.15}s` }} strokeWidth="1" />
            <text x={x + 28} y="85" className="mid sm">{[L('ABOUT', 'TENTANG'), L('SERVICES', 'LAYANAN'), L('BLOG', 'BLOG'), L('CONTACT', 'KONTAK')][i]}</text>
          </g>
        ))}
      </g>

      {/* desktop */}
      <g className="mx-fade" style={{ opacity: designed ? 1 : 0.1 }}>
        <rect x="34" y="108" width="206" height="144" rx="6" style={{ fill: ink(0.03), stroke: 'var(--fg)' }} strokeWidth="1" />
        <line x1="34" y1="124" x2="240" y2="124" style={{ stroke: ink(0.4) }} strokeWidth="1" />
        <rect x="70" y="112" width="120" height="8" rx="4" style={{ fill: ink(0.08), stroke: ink(0.3) }} strokeWidth="0.8" />
        <text x="130" y="118.5" className="mid sm" style={{ fontSize: 6 }}>yourbrand.id</text>
        {block(44, 132, 186, 40, 0)}{block(44, 180, 58, 62, 1)}{block(108, 180, 58, 62, 2)}{block(172, 180, 58, 62, 3)}
        <text x="56" y="156" className="b" style={{ fontSize: 13, opacity: designed ? 1 : 0 }}>Aa</text>
      </g>
      {/* tablet */}
      <g className="mx-fade" style={{ opacity: built ? 1 : 0, transitionDelay: '200ms' }}>
        <rect x="252" y="130" width="58" height="92" rx="6" style={{ fill: ink(0.03), stroke: 'var(--fg)' }} strokeWidth="1" />
        {block(258, 138, 46, 24, 4)}{block(258, 168, 46, 20, 5)}{block(258, 194, 46, 20, 6)}
      </g>
      {/* phone */}
      <g className="mx-fade" style={{ opacity: built ? 1 : 0, transitionDelay: '400ms' }}>
        <rect x="324" y="148" width="36" height="68" rx="6" style={{ fill: ink(0.03), stroke: 'var(--fg)' }} strokeWidth="1" />
        {block(329, 156, 26, 20, 7)}{block(329, 182, 26, 28, 8)}
      </g>
      {/* palette */}
      <g className="mx-fade" style={{ opacity: designed ? 1 : 0 }}>
        {[1, 0.6, 0.3, 0.12].map((o, i) => <circle key={i} cx={52 + i * 16} cy="268" r="5.5" style={{ fill: 'var(--fg)', opacity: o, stroke: ink(0.4) }} strokeWidth="0.8" />)}
      </g>

      {/* speed */}
      <g className="mx-fade" style={{ opacity: tuned ? 1 : 0 }}>
        <circle cx="62" cy="310" r="22" fill="none" style={{ stroke: ink(0.15) }} strokeWidth="4" />
        <circle cx="62" cy="310" r="22" fill="none" pathLength={1} className="mx-draw" style={{ stroke: 'var(--fg)', strokeDasharray: 1, strokeDashoffset: tuned ? 0.08 : 1, transform: 'rotate(-90deg)', transformOrigin: '62px 310px', transitionDuration: '1.6s' }} strokeWidth="4" strokeLinecap="round" />
        <text x="62" y="313" className="mid b">{L('FAST', 'CEPAT')}</text>
        <text x="110" y="300" className="sm">{L('BEFORE', 'SEBELUM')}</text>
        <rect x="160" y="294" width="200" height="7" rx="3.5" style={{ fill: ink(0.14), stroke: ink(0.5) }} strokeDasharray="3 3" strokeWidth="0.8" />
        <text x="110" y="324" className="sm">{L('AFTER', 'SESUDAH')}</text>
        <rect x="160" y="318" width={tuned ? 62 : 0} height="7" rx="3.5" style={{ fill: 'var(--fg)', transition: 'width 1.2s cubic-bezier(.2,.7,.2,1)' }} />
      </g>

      {/* launch */}
      {live && (
        <g>
          <circle cx="226" cy="116" r="3" className="ivss-rec" />
          <text x="234" y="119" className="sm b">LIVE</text>
        </g>
      )}
      {live && !reduce && [[290, 250], [330, 262], [350, 236]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="3" style={{ fill: 'var(--fg)' }}>
          <animate attributeName="opacity" values="0;1;0" dur="2.4s" begin={`${i * 0.7}s`} repeatCount="indefinite" />
          <animate attributeName="r" values="1;4;1" dur="2.4s" begin={`${i * 0.7}s`} repeatCount="indefinite" />
        </circle>
      ))}

      <SidePanels stage={stage} panels={panels} trace={trace} traceTitle={L('PROJECT TRACE', 'JEJAK PROYEK')} />
    </>
  )
}
