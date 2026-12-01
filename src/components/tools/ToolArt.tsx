import type { ToolSlug } from '@/lib/tools'

/**
 * One small animated illustration per tool, for the /tools/ cards. Every one shows what its tool actually does
 * (a hash changing completely when one letter changes, a QR code assembling, a subnet being cut into smaller blocks, ...).
 * Pure SVG + CSS (.ta-* in globals.css), drawn in currentColor so it works in both themes. Decorative: the card text describes the tool.
 * Animations only play while the card is hovered / focused (see the @H rules in globals.css); at rest each one shows a still first state.
 */
const V = '0 0 320 190'

/* ───────────── hash: one letter changes, the whole digest changes ───────────── */
function HashArt() {
  return (
    <svg viewBox={V} aria-hidden="true">
      <rect className="ln o4" x="22" y="20" width="100" height="36" rx="7" />
      <text className="ta-fade-a" x="72" y="43" textAnchor="middle" fontSize="15">hello</text>
      <text className="ta-fade-b" x="72" y="43" textAnchor="middle" fontSize="15">hell<tspan className="ta-hl">p</tspan></text>
      <path className="ln o3 ta-flow" d="M128 38 H152" strokeDasharray="3 4" />
      <circle className="ln o4" cx="178" cy="38" r="19" />
      <circle className="ln o2 ta-spin" cx="178" cy="38" r="26" strokeDasharray="2 5" />
      <text x="178" y="45" textAnchor="middle" fontSize="20">#</text>
      <path className="ln o3 ta-flow" d="M204 38 H232" strokeDasharray="3 4" />
      <rect className="ln o3" x="238" y="26" width="60" height="24" rx="12" />
      <text className="o4" x="268" y="41.5" textAnchor="middle" fontSize="9.5" letterSpacing="1">SHA-256</text>

      <rect className="ln o3" x="22" y="72" width="276" height="96" rx="10" />
      <text className="o2" x="34" y="90" fontSize="8" letterSpacing="2">DIGEST</text>
      <text className="o2" x="286" y="90" fontSize="8" letterSpacing="2" textAnchor="end">256 BIT</text>
      <g className="ta-fade-a" fontSize="10.5">
        <text x="34" y="118">2cf24dba5fb0a30e26e83b2ac5b9e29e</text>
        <text x="34" y="140">1b161e5c1fa7425e73043362938b9824</text>
      </g>
      <g className="ta-fade-b" fontSize="10.5">
        <text x="34" y="118">fdd7585e08c4e2afd71dcabdb4636c89</text>
        <text x="34" y="140">d557a3f42db9e2040c8bbd1708aa4ce7</text>
      </g>
      <rect className="fl ta-scan" x="30" y="100" width="34" height="48" rx="3" opacity=".1" />
      <path className="ln o2" d="M34 154 H286" strokeDasharray="1 4" />
    </svg>
  )
}

/* ───────────── qr: a code assembles cell by cell under a scan line, logo in the middle ───────────── */
const N = 15
const inFinder = (i: number, j: number) => (i < 6 && j < 6) || (i > 8 && j < 6) || (i < 6 && j > 8)
const inLogo = (i: number, j: number) => i >= 6 && i <= 8 && j >= 6 && j <= 8
function QrArt() {
  const C = 8, X0 = 100, Y0 = 35
  const cells: React.ReactNode[] = []
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    if (inFinder(i, j) || inLogo(i, j)) continue
    if ((i * 37 + j * 91 + i * j * 13) % 7 >= 3) continue
    cells.push(<rect key={`${i}-${j}`} className="fl ta-q" x={X0 + i * C + 1} y={Y0 + j * C + 1} width={C - 2} height={C - 2} rx="1" style={{ animationDelay: `${((i + j) * 0.09).toFixed(2)}s` }} />)
  }
  const finder = (fx: number, fy: number) => (
    <g key={`${fx}-${fy}`}>
      <rect className="ln" x={X0 + fx * C + 1} y={Y0 + fy * C + 1} width={C * 5 - 2} height={C * 5 - 2} rx="3" strokeWidth="1.6" />
      <rect className="fl" x={X0 + fx * C + C * 1.5} y={Y0 + fy * C + C * 1.5} width={C * 2} height={C * 2} rx="2" />
    </g>
  )
  const chips = ['URL', 'WIFI', 'WA', 'VCARD']
  return (
    <svg viewBox={V} aria-hidden="true">
      {finder(0, 0)}{finder(10, 0)}{finder(0, 10)}
      {cells}
      <rect className="ln o4" x={X0 + 6 * C + 1} y={Y0 + 6 * C + 1} width={C * 3 - 2} height={C * 3 - 2} rx="5" />
      <text x={X0 + 7.5 * C} y={Y0 + 7.5 * C + 4} textAnchor="middle" fontSize="11" fontWeight="700">T</text>
      <g className="ln o3">
        <path d="M86 25 V21 H90 M174 25 V21 H170 M86 157 V161 H90 M174 157 V161 H170" transform="translate(0 0)" />
      </g>
      <rect className="ta-qscan" x="94" y="35" width="132" height="3" rx="1.5" />
      {chips.map((c, k) => (
        <g key={c}>
          <rect className="ln o3" x="22" y={34 + k * 30} width="46" height="20" rx="10" />
          <rect className={`fl ta-chip${k === 0 ? ' on' : ''}`} x="22" y={34 + k * 30} width="46" height="20" rx="10" style={{ animationDelay: `${k * 1.5}s` }} />
          <text className={`ta-chiptx${k === 0 ? ' on' : ''}`} x="45" y={47.5 + k * 30} textAnchor="middle" fontSize="8.5" letterSpacing="1" style={{ animationDelay: `${k * 1.5}s` }}>{c}</text>
        </g>
      ))}
      <text className="o2" x="298" y="170" textAnchor="end" fontSize="8" letterSpacing="2">SVG · PNG</text>
    </svg>
  )
}

/* ───────────── subnet: 32 bits, the network / host boundary slides and the address space splits ───────────── */
function SubnetArt() {
  const bits: React.ReactNode[] = []
  for (let b = 0; b < 32; b++) {
    const x = 23 + Math.floor(b / 8) * 71 + (b % 8) * 7.6
    const grp = b < 24 ? 'a' : b < 26 ? 'p2' : b < 28 ? 'p3' : 'h'
    bits.push(<rect key={b} className="ln o3" x={x} y="46" width="6" height="14" rx="1.5" />)
    if (grp !== 'h') bits.push(<rect key={`f${b}`} className={`fl ${grp === 'p2' ? 'ta-p2' : grp === 'p3' ? 'ta-p3' : ''}`} x={x} y="46" width="6" height="14" rx="1.5" opacity={grp === 'a' ? 0.85 : undefined} />)
  }
  const quarter = [1, 2, 3].map(k => <path key={`q${k}`} className="ln o4 ta-p2" d={`M${23 + 68.5 * k} 88 V122`} />)
  const sixteenth = Array.from({ length: 15 }, (_, k) => k + 1).filter(k => k % 4 !== 0).map(k => <path key={`s${k}`} className="ln o4 ta-p3" d={`M${23 + 17.125 * k} 88 V122`} />)
  return (
    <svg viewBox={V} aria-hidden="true">
      <text className="o3" x="23" y="30" fontSize="9" letterSpacing="1.5">192.168.1.0</text>
      <text className="ta-l1" x="297" y="30" fontSize="11" textAnchor="end" fontWeight="700">/24</text>
      <text className="ta-l2" x="297" y="30" fontSize="11" textAnchor="end" fontWeight="700">/26</text>
      <text className="ta-l3" x="297" y="30" fontSize="11" textAnchor="end" fontWeight="700">/28</text>
      {bits}
      <text className="o2" x="23" y="78" fontSize="7.5" letterSpacing="2">NETWORK</text>
      <text className="o2" x="297" y="78" fontSize="7.5" letterSpacing="2" textAnchor="end">HOSTS</text>
      <rect className="ln o4" x="23" y="88" width="274" height="34" rx="4" />
      {quarter}{sixteenth}
      <rect className="fl ta-blink" x="24" y="89" width="16" height="32" rx="2" opacity=".18" />
      <path className="ln o3 ta-flow" d="M160 132 V146" strokeDasharray="2 3" />
      <text className="ta-l1" x="160" y="165" fontSize="9.5" textAnchor="middle" letterSpacing="1">255.255.255.0 · 254 hosts</text>
      <text className="ta-l2" x="160" y="165" fontSize="9.5" textAnchor="middle" letterSpacing="1">255.255.255.192 · 62 hosts</text>
      <text className="ta-l3" x="160" y="165" fontSize="9.5" textAnchor="middle" letterSpacing="1">255.255.255.240 · 14 hosts</text>
    </svg>
  )
}

/* ───────────── favicon: one icon fans out into every size ───────────── */
function FaviconArt() {
  const sizes = [{ s: 56, l: '180' }, { s: 40, l: '48' }, { s: 28, l: '32' }, { s: 16, l: '16' }]
  let x = 148
  return (
    <svg viewBox={V} aria-hidden="true">
      <defs>
        <g id="taFavG"><path d="M-9 -10 H9 V-5 H3 V10 H-3 V-5 H-9 Z" /></g>
      </defs>
      <path className="ln o3" d="M22 40 H132 Q138 40 138 46 V52 H22 Z" />
      <rect className="fl" x="30" y="43" width="7" height="7" rx="1.5" />
      <text className="o3" x="44" y="50" fontSize="7.5" letterSpacing=".5">torchengineer.com</text>
      <g className="ta-float">
        <rect className="ln" x="34" y="84" width="76" height="76" rx="18" strokeWidth="1.5" />
        <use href="#taFavG" className="fl" transform="translate(72 122) scale(2.2)" />
      </g>
      {sizes.map((z, k) => {
        const cx = x + z.s / 2
        const out = (
          <g key={z.l} className="ta-pop" style={{ animationDelay: `${k * 0.25}s` }}>
            <path className="ln o3 ta-flow" d={`M112 122 Q${(112 + cx) / 2} ${122 - 34 + k * 8} ${cx} ${160 - z.s - 6}`} strokeDasharray="2 4" />
            <rect className="ln" x={x} y={160 - z.s} width={z.s} height={z.s} rx={z.s * 0.24} />
            <use href="#taFavG" className="fl" transform={`translate(${cx} ${160 - z.s / 2}) scale(${z.s / 34})`} />
            <text className="o3" x={cx} y="176" textAnchor="middle" fontSize="8">{z.l}</text>
          </g>
        )
        x += z.s + 14
        return out
      })}
    </svg>
  )
}

/* ───────────── dice: two dice tumbling, a fair histogram below ───────────── */
const PIPS: Record<number, [number, number][]> = {
  1: [[32, 32]],
  2: [[16, 16], [48, 48]],
  3: [[16, 16], [32, 32], [48, 48]],
  4: [[16, 16], [48, 16], [16, 48], [48, 48]],
  5: [[16, 16], [48, 16], [32, 32], [16, 48], [48, 48]],
  6: [[16, 16], [48, 16], [16, 32], [48, 32], [16, 48], [48, 48]],
}
function Die({ x, y, order, cls }: { x: number; y: number; order: number[]; cls: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse className={`fl ta-shadow ${cls}`} cx="32" cy="76" rx="26" ry="4" opacity=".15" />
      <g className={`ta-die ${cls}`}>
        <rect className="ln" x="0" y="0" width="64" height="64" rx="13" strokeWidth="1.5" />
        {order.map((n, k) => (
          <g key={k} className="ta-face" style={{ animationDelay: `${k * 2.4}s` }}>
            {PIPS[n].map(([px, py], q) => <circle key={q} className="fl" cx={px} cy={py} r="4.4" />)}
          </g>
        ))}
      </g>
    </g>
  )
}
function DiceArt() {
  return (
    <svg viewBox={V} aria-hidden="true">
      <Die x={78} y={28} order={[3, 5, 1, 6, 2, 4]} cls="a" />
      <Die x={178} y={34} order={[6, 2, 4, 1, 5, 3]} cls="b" />
      <path className="ln o2" d="M22 132 H298" strokeDasharray="1 4" />
      {[0.55, 0.8, 0.42, 0.7, 0.9, 0.6].map((h, k) => (
        <g key={k}>
          <rect className="fl ta-bar o3" x={92 + k * 22} y={170 - h * 30} width="10" height={h * 30} rx="2" style={{ animationDelay: `${k * 0.3}s` }} />
          <text className="o2" x={97 + k * 22} y="184" fontSize="7" textAnchor="middle">{k + 1}</text>
        </g>
      ))}
    </svg>
  )
}

/* ───────────── documents: a page becomes another page ───────────── */
function Page({ x, label, kind }: { x: number; label: string; kind: 'text' | 'flat' }) {
  const rows = [70, 84, 98, 112, 126, 140]
  const w = [62, 54, 62, 40, 58, 30]
  return (
    <g>
      <path className="ln" d={`M${x} 28 h70 l24 24 v104 h-94 z`} strokeWidth="1.4" />
      <path className="ln o3" d={`M${x + 70} 28 v24 h24`} />
      <rect className="ln o4" x={x + 12} y="36" width="40" height="13" rx="6.5" />
      <text x={x + 32} y="45.5" textAnchor="middle" fontSize="7.5" letterSpacing="1.2">{label}</text>
      {rows.map((y, k) => kind === 'text'
        ? <path key={k} className="ln o4 ta-draw" d={`M${x + 14} ${y} h${w[k]}`} pathLength={1} style={{ animationDelay: `${k * 0.18}s` }} />
        : <rect key={k} className="fl o3 ta-draw-flat" x={x + 14} y={y - 3} width={w[k]} height="6" rx="1.5" style={{ animationDelay: `${k * 0.18}s` }} />)}
    </g>
  )
}
function Chevrons() {
  return (
    <g>
      {[0, 1, 2].map(k => (
        <path key={k} className="ln ta-chev" d={`M${142 + k * 12} 82 l8 10 l-8 10`} strokeWidth="1.6" style={{ animationDelay: `${k * 0.2}s` }} />
      ))}
    </g>
  )
}
function DocxToPdfArt() {
  return (
    <svg viewBox={V} aria-hidden="true">
      <Page x={26} label="DOCX" kind="text" />
      <Chevrons />
      <Page x={200} label="PDF" kind="flat" />
      <g className="ln o3"><path d="M236 156 l8 0" /></g>
    </svg>
  )
}
function PdfToWordArt() {
  return (
    <svg viewBox={V} aria-hidden="true">
      <Page x={26} label="PDF" kind="flat" />
      <g transform="translate(60 152)" className="o4">
        <rect className="ln" x="-7" y="-1" width="14" height="10" rx="2" />
        <path className="ln" d="M-4 -1 V-5 a4 4 0 0 1 8 0 V-1" />
      </g>
      <Chevrons />
      <Page x={200} label="DOCX" kind="text" />
      <rect className="fl ta-sel" x="214" y="109" width="58" height="6" opacity=".16" />
      <rect className="fl ta-caret" x="244" y="136" width="1.6" height="11" />
    </svg>
  )
}

/* ───────────── image converter: same picture, lighter file ───────────── */
function ImageArt() {
  return (
    <svg viewBox={V} aria-hidden="true">
      <rect className="ln" x="26" y="22" width="156" height="104" rx="9" strokeWidth="1.4" />
      <circle className="ln o4" cx="62" cy="54" r="10" />
      <path className="ln" d="M26 112 L74 72 L104 98 L134 64 L182 108" />
      <path className="ln o3" d="M26 126 H182" />
      <g className="ta-pixel" opacity="0">
        {Array.from({ length: 6 }, (_, k) => <path key={k} className="ln o2" d={`M${26 + k * 26} 22 V126`} />)}
        {Array.from({ length: 4 }, (_, k) => <path key={k} className="ln o2" d={`M26 ${22 + k * 26} H182`} />)}
      </g>
      {['PNG', 'JPG', 'WEBP'].map((f, k) => (
        <g key={f}>
          <rect className="ln o3" x="214" y={26 + k * 34} width="78" height="24" rx="12" />
          <rect className={`fl ta-chip3${k === 0 ? ' on' : ''}`} x="214" y={26 + k * 34} width="78" height="24" rx="12" style={{ animationDelay: `${k * 2.5}s` }} />
          <text className={`ta-chip3tx${k === 0 ? ' on' : ''}`} x="253" y={42 + k * 34} textAnchor="middle" fontSize="9.5" letterSpacing="2" style={{ animationDelay: `${k * 2.5}s` }}>{f}</text>
        </g>
      ))}
      <path className="ln o3 ta-flow" d="M186 74 H208" strokeDasharray="2 4" />
      <rect className="ln o3" x="26" y="146" width="212" height="8" rx="4" />
      <rect className="fl ta-size" x="26" y="146" width="212" height="8" rx="4" />
      <text className="ta-l1" x="294" y="154" textAnchor="end" fontSize="9">2.4 MB</text>
      <text className="ta-l2" x="294" y="154" textAnchor="end" fontSize="9">820 KB</text>
      <text className="ta-l3" x="294" y="154" textAnchor="end" fontSize="9">310 KB</text>
    </svg>
  )
}

/* ───────────── watermark: a stamp presses TORCH into the page ───────────── */
function WatermarkArt() {
  const tiles: React.ReactNode[] = []
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) {
    tiles.push(<text key={`${r}-${c}`} className="ta-wm" x={100 + c * 50 + (r % 2) * 22} y={62 + r * 34} fontSize="12" letterSpacing="2" fontWeight="700" transform={`rotate(-28 ${100 + c * 50} ${62 + r * 34})`} style={{ animationDelay: `${(r + c) * 0.12}s` }}>TORCH</text>)
  }
  return (
    <svg viewBox={V} aria-hidden="true">
      <defs><clipPath id="taWmClip"><rect x="74" y="20" width="132" height="150" rx="10" /></clipPath></defs>
      <rect className="ln" x="74" y="20" width="132" height="150" rx="10" strokeWidth="1.4" />
      {[44, 58, 72, 86, 100, 114, 128, 142, 156].map((y, k) => <path key={y} className="ln o3" d={`M90 ${y} h${[96, 80, 96, 64, 88, 96, 72, 90, 50][k]}`} />)}
      <g clipPath="url(#taWmClip)">{tiles}</g>
      <g className="ta-stamp">
        <rect className="ln" x="232" y="34" width="26" height="30" rx="6" />
        <rect className="fl" x="241" y="64" width="8" height="26" rx="2" />
        <rect className="ln" x="222" y="90" width="46" height="12" rx="4" />
      </g>
      <text className="o2" x="298" y="170" textAnchor="end" fontSize="8" letterSpacing="2">35%</text>
    </svg>
  )
}

/* ───────────── compress pdf: a page is squeezed smaller ───────────── */
function CompressPdfArt() {
  return (
    <svg viewBox={V} aria-hidden="true">
      <g className="ta-squeeze">
        <rect className="ln" x="104" y="20" width="112" height="150" rx="10" strokeWidth="1.4" />
        {[46, 62, 78, 94, 110, 126, 142].map((y, k) => <path key={y} className="ln o3" d={`M120 ${y} h${[80, 64, 80, 48, 72, 80, 40][k]}`} />)}
      </g>
      <path className="ln o3" d="M70 95 h22 m-6 -6 l6 6 l-6 6" />
      <path className="ln o3" d="M250 95 h-22 m6 -6 l-6 6 l6 6" />
      <text className="o2" x="298" y="170" textAnchor="end" fontSize="8" letterSpacing="2">-70%</text>
    </svg>
  )
}

const ART: Record<ToolSlug, () => React.JSX.Element> = {
  hash: HashArt, qr: QrArt, subnet: SubnetArt, favicon: FaviconArt, dice: DiceArt,
  'docx-to-pdf': DocxToPdfArt, 'pdf-to-word': PdfToWordArt, 'image-converter': ImageArt, watermark: WatermarkArt, 'compress-pdf': CompressPdfArt,
}

export function ToolArt({ slug }: { slug: ToolSlug }) {
  const A = ART[slug]
  return <div className={`ta ta-${slug}`} aria-hidden="true"><A /></div>
}
