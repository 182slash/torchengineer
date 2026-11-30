import { useEffect, useRef, useState } from 'react'
import { ink, tx, type SceneProps } from './shared'

/*
 * IntelGraph — a living relationship graph. Raw points drift in, settle into typed groups, link up into a
 * network (hover a node to light up its neighbours), get traced and cross-checked on a timeline, then are
 * condensed into a source-cited report. Node positions are tweened in JS so edges always follow the nodes.
 */
type Kind = 'p' | 'o' | 'l' | 'e' | 'd' | 'i'
type Pt = [number, number]
type N = { k: Kind; code: string; scatter: Pt; cluster: Pt; graph: Pt }
type Rel = 'v' | 'a' | 'h' // verified · alleged · hypothesis

const NODES: N[] = [
  { k: 'p', code: 'P-01', scatter: [310, 76], cluster: [92, 86], graph: [200, 150] },
  { k: 'p', code: 'P-02', scatter: [66, 232], cluster: [120, 106], graph: [292, 196] },
  { k: 'o', code: 'O-01', scatter: [146, 58], cluster: [256, 84], graph: [118, 112] },
  { k: 'o', code: 'O-02', scatter: [336, 236], cluster: [288, 102], graph: [286, 104] },
  { k: 'l', code: 'L-01', scatter: [236, 112], cluster: [88, 198], graph: [76, 198] },
  { k: 'l', code: 'L-02', scatter: [88, 128], cluster: [122, 214], graph: [330, 160] },
  { k: 'e', code: 'E-01', scatter: [292, 160], cluster: [250, 192], graph: [140, 238] },
  { k: 'e', code: 'E-02', scatter: [168, 250], cluster: [282, 206], graph: [262, 246] },
  { k: 'd', code: 'D-01', scatter: [60, 54], cluster: [178, 122], graph: [170, 60] },
  { k: 'd', code: 'D-02', scatter: [352, 134], cluster: [204, 136], graph: [62, 58] },
  { k: 'd', code: 'D-03', scatter: [196, 190], cluster: [184, 150], graph: [336, 58] },
  { k: 'i', code: 'ID-01', scatter: [120, 186], cluster: [178, 240], graph: [150, 195] },
  { k: 'i', code: 'ID-02', scatter: [262, 48], cluster: [206, 250], graph: [58, 140] },
  { k: 'e', code: 'E-03', scatter: [230, 252], cluster: [266, 224], graph: [200, 262] },
]
const EDGES: { a: number; b: number; r: Rel }[] = [
  { a: 8, b: 0, r: 'v' }, { a: 0, b: 2, r: 'v' }, { a: 2, b: 4, r: 'v' },
  { a: 0, b: 1, r: 'a' }, { a: 0, b: 11, r: 'v' }, { a: 1, b: 3, r: 'a' }, { a: 2, b: 3, r: 'h' },
  { a: 3, b: 5, r: 'v' }, { a: 0, b: 6, r: 'v' }, { a: 1, b: 7, r: 'v' }, { a: 6, b: 4, r: 'h' },
  { a: 7, b: 5, r: 'a' }, { a: 9, b: 2, r: 'v' }, { a: 10, b: 3, r: 'v' }, { a: 12, b: 11, r: 'h' },
  { a: 12, b: 2, r: 'v' }, { a: 13, b: 6, r: 'v' }, { a: 13, b: 7, r: 'a' },
]
const TRACED = [0, 1, 2]            // edges walked by the analysis pass (D-01 → P-01 → O-01 → L-01)
const CONFLICT = 5                  // edge whose sources disagree
const TAGGED = [0, 1, 2, 5, 8, 9]   // edges that show a [n] source tag in the final report
const DEG = NODES.map((_, i) => EDGES.filter(e => e.a === i || e.b === i).length)
const NBR = NODES.map((_, i) => new Set(EDGES.flatMap(e => (e.a === i ? [e.b] : e.b === i ? [e.a] : []))))
const HULLS: { c: Pt; en: string; id: string }[] = [
  { c: [105, 96], en: 'PEOPLE', id: 'ORANG' }, { c: [272, 92], en: 'ORGANISATIONS', id: 'ORGANISASI' },
  { c: [105, 207], en: 'PLACES', id: 'LOKASI' }, { c: [266, 207], en: 'EVENTS', id: 'KEJADIAN' },
  { c: [190, 136], en: 'DOCUMENTS', id: 'DOKUMEN' }, { c: [192, 246], en: 'DIGITAL IDs', id: 'AKUN DIGITAL' },
]
const TICKS = [66, 112, 170, 214, 262, 320]

const radius = (i: number, stage: number) => (stage >= 2 ? 3.6 + 1.25 * Math.sqrt(DEG[i]) : 4.6)

function NodeShape({ k, r, stage, dim }: { k: Kind; r: number; stage: number; dim: boolean }) {
  const solid = stage >= 1
  const style = { fill: solid ? 'var(--fg)' : 'none', stroke: solid ? 'var(--fg)' : ink(0.55), transition: 'fill .5s ease, stroke .5s ease', opacity: dim ? 0.22 : 1 }
  const sw = 1.2
  if (k === 'p') return <circle r={r} strokeWidth={sw} style={style} />
  if (k === 'o') return <rect x={-r} y={-r} width={r * 2} height={r * 2} strokeWidth={sw} style={style} />
  if (k === 'l') return <polygon points={`0,${-r * 1.15} ${r * 1.1},${r * 0.85} ${-r * 1.1},${r * 0.85}`} strokeWidth={sw} style={style} />
  if (k === 'e') return <polygon points={`0,${-r * 1.2} ${r * 1.2},0 0,${r * 1.2} ${-r * 1.2},0`} strokeWidth={sw} style={style} />
  if (k === 'd') return <rect x={-r * 0.8} y={-r} width={r * 1.6} height={r * 2} rx="1" strokeWidth={sw} style={style} />
  return (
    <g style={{ opacity: dim ? 0.22 : 1 }}>
      <circle r={r} strokeWidth={sw} style={{ fill: 'var(--bg)', stroke: solid ? 'var(--fg)' : ink(0.55), transition: 'stroke .5s ease' }} />
      <circle r={r * 0.35} style={{ fill: solid ? 'var(--fg)' : 'none', transition: 'fill .5s ease' }} />
    </g>
  )
}

export function IntelGraphScene({ stage, locale, reduce }: SceneProps) {
  const L = (en: string, id: string) => tx(locale, en, id)
  const pos = useRef<Pt[]>(NODES.map(n => [...n.scatter] as Pt))
  const stageRef = useRef(stage)
  stageRef.current = stage
  const clock = useRef(0)
  const host = useRef<SVGGElement>(null)
  const [, frame] = useState(0)
  const [hover, setHover] = useState<number | null>(null)

  const targetOf = (n: N, s: number) => (s === 0 ? n.scatter : s === 1 ? n.cluster : n.graph)

  useEffect(() => {
    if (reduce) {                                    // static final layout, no loop
      NODES.forEach((n, i) => { pos.current[i] = [...targetOf(n, stage)] as Pt })
      frame(x => x + 1)
      return
    }
    let raf = 0
    let last = performance.now()
    let acc = 0
    let visible = true
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting })
    const svg = host.current?.ownerSVGElement
    if (svg) io.observe(svg)
    const step = (now: number) => {
      raf = requestAnimationFrame(step)
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      if (!visible) return
      clock.current += dt
      acc += dt
      const k = 1 - Math.exp(-dt * 4.2)
      const s = stageRef.current
      NODES.forEach((n, i) => {
        const t = targetOf(n, s)
        pos.current[i][0] += (t[0] - pos.current[i][0]) * k
        pos.current[i][1] += (t[1] - pos.current[i][1]) * k
      })
      if (acc >= 1 / 30) { acc = 0; frame(x => x + 1) }
    }
    raf = requestAnimationFrame(step)
    return () => { cancelAnimationFrame(raf); io.disconnect() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduce, reduce ? stage : 0])

  const t = clock.current
  const amp = reduce ? 0 : stage === 0 ? 4.5 : stage === 1 ? 2.4 : 2.1
  const P: Pt[] = pos.current.map((p, i) => [p[0] + Math.sin(t * 0.8 + i * 1.7) * amp, p[1] + Math.cos(t * 0.65 + i * 2.3) * amp])
  const focus = stage >= 2 && hover !== null ? hover : null
  const lit = (i: number) => focus === null || i === focus || NBR[focus].has(i)
  const litEdge = (a: number, b: number) => focus === null || a === focus || b === focus

  const mid = (a: number, b: number): Pt => [(P[a][0] + P[b][0]) / 2, (P[a][1] + P[b][1]) / 2]
  const along = (a: number, b: number, f: number): Pt => [P[a][0] + (P[b][0] - P[a][0]) * f, P[a][1] + (P[b][1] - P[a][1]) * f]
  const relStyle = (r: Rel, traced: boolean) => ({
    stroke: traced && stage >= 3 ? 'var(--fg)' : ink(r === 'v' ? 0.55 : r === 'a' ? 0.5 : 0.42),
    strokeWidth: traced && stage >= 3 ? 1.7 : 1,
    strokeDasharray: r === 'v' ? undefined : r === 'a' ? '5 4' : '1.5 4',
    transition: 'stroke .5s ease, stroke-width .5s ease, opacity .55s ease',
  })

  const trace = [
    L('SOURCES COLLECTED', 'SUMBER DIKUMPULKAN'),
    L('ENTITIES PROFILED', 'ENTITAS DIPROFILKAN'),
    L('LINKS MAPPED', 'RELASI DIPETAKAN'),
    L('TIMELINE + AI CHECK', 'LINIMASA + CEK AI'),
    L('REPORT · CITED', 'LAPORAN · BERSUMBER'),
  ]
  const rows = [
    L('▸ 8 sources logged', '▸ 8 sumber dicatat'),
    L('▸ 14 entities profiled', '▸ 14 entitas diprofilkan'),
    L('▸ 18 links mapped', '▸ 18 relasi dipetakan'),
    L('▸ 6 events sequenced', '▸ 6 peristiwa diurutkan'),
  ]
  const legend: [Kind, string][] = [['p', L('PERSON', 'ORANG')], ['o', 'ORG'], ['l', L('PLACE', 'LOKASI')], ['e', L('EVENT', 'ACARA')], ['d', L('DOC', 'DOK')], ['i', L('ID', 'AKUN')]]
  const done = stage >= 4

  return (
    <>
      <g ref={host}>
        <rect x="16" y="16" width="364" height="334" rx="10" className="mx-panel" />
        {/* faint field grid */}
        <g style={{ stroke: ink(0.06) }} strokeWidth="1">
          {[76, 136, 196, 256].map(y => <line key={y} x1="24" y1={y} x2="372" y2={y} />)}
          {[76, 136, 196, 256, 316].map(x => <line key={x} x1={x} y1="24" x2={x} y2="276" />)}
        </g>
      </g>

      {/* group hulls (organise step) */}
      {HULLS.map(h => (
        <g key={h.en} className="mx-fade" style={{ opacity: stage === 1 ? 1 : 0 }}>
          <circle cx={h.c[0]} cy={h.c[1]} r="36" fill="none" style={{ stroke: ink(0.35) }} strokeWidth="1" strokeDasharray="3 4" />
          <text x={h.c[0]} y={h.c[1] - 42} className="mid sm">{L(h.en, h.id)}</text>
        </g>
      ))}

      {/* analysis scan sweep */}
      {stage === 3 && !reduce && (
        <line x1={24 + ((t * 70) % 348)} y1="24" x2={24 + ((t * 70) % 348)} y2="276" style={{ stroke: 'var(--fg)' }} strokeWidth="1" opacity="0.35" />
      )}

      {/* edges */}
      {EDGES.map((e, i) => {
        const traced = TRACED.includes(i)
        const conflict = i === CONFLICT && stage >= 3
        return (
          <line
            key={i}
            x1={P[e.a][0]} y1={P[e.a][1]} x2={P[e.b][0]} y2={P[e.b][1]}
            style={{ ...relStyle(e.r, traced), opacity: stage >= 2 ? (litEdge(e.a, e.b) ? 1 : 0.1) : 0, transitionDelay: stage === 2 ? `${i * 55}ms` : '0ms', ...(conflict ? { strokeDasharray: '2 3' } : {}) }}
          />
        )
      })}

      {/* particles walking the traced path */}
      {stage === 3 && !reduce && TRACED.map((ei, j) => {
        const e = EDGES[ei]
        const f = (t * 0.5 + j * 0.34) % 1
        const [x, y] = along(e.a, e.b, f)
        return <circle key={ei} cx={x} cy={y} r="2.6" style={{ fill: 'var(--fg)' }} />
      })}

      {/* conflict flag */}
      <g className="mx-fade" style={{ opacity: stage >= 3 ? 1 : 0 }}>
        <g transform={`translate(${mid(EDGES[CONFLICT].a, EDGES[CONFLICT].b)[0].toFixed(1)} ${mid(EDGES[CONFLICT].a, EDGES[CONFLICT].b)[1].toFixed(1)})`}>
          <circle r="6.5" style={{ fill: 'var(--fg)' }} />
          <text y="3" className="mid inv b">!</text>
          <text x="12" y="3" className="sm">{L('CONFLICT', 'KONFLIK')}</text>
        </g>
      </g>

      {/* source tags in the final report */}
      {TAGGED.map((ei, n) => {
        const [x, y] = mid(EDGES[ei].a, EDGES[ei].b)
        return <text key={ei} x={x + 7} y={y - 5} className="sm b mx-fade" style={{ opacity: done ? 1 : 0, transitionDelay: done ? `${n * 90}ms` : '0ms' }}>{`[${n + 1}]`}</text>
      })}

      {/* nodes */}
      {NODES.map((n, i) => {
        const r = radius(i, stage)
        const showCode = stage === 1 || (stage >= 2 && (DEG[i] >= 3 || focus === i))
        return (
          <g
            key={n.code}
            transform={`translate(${P[i][0].toFixed(1)} ${P[i][1].toFixed(1)})`}
            style={{ cursor: stage >= 2 ? 'pointer' : 'default' }}
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(h => (h === i ? null : h))}
          >
            <circle r="13" fill="transparent" />
            {stage >= 3 && DEG[i] >= 4 && !reduce && (
              <circle r={r + 3 + ((t * 6 + i * 3) % 9)} fill="none" style={{ stroke: 'var(--fg)', opacity: Math.max(0, 0.5 - ((t * 6 + i * 3) % 9) / 18) }} strokeWidth="1" />
            )}
            <NodeShape k={n.k} r={r} stage={stage} dim={!lit(i)} />
            <text y={r + 11} className="mid sm mx-fade" style={{ opacity: showCode && lit(i) ? 0.85 : 0 }}>{n.code}</text>
          </g>
        )
      })}

      {/* timeline */}
      <g className="mx-fade" style={{ opacity: stage >= 3 ? 1 : 0 }}>
        <text x="40" y="288" className="sm">{L('TIMELINE', 'LINIMASA')}</text>
        <line x1="40" y1="298" x2="356" y2="298" style={{ stroke: ink(0.4) }} strokeWidth="1" />
        <line x1="262" y1="298" x2="320" y2="298" style={{ stroke: 'var(--bg)' }} strokeWidth="3" />
        <line x1="262" y1="298" x2="320" y2="298" style={{ stroke: ink(0.5) }} strokeWidth="1" strokeDasharray="2 4" />
        <text x="291" y="311" className="mid sm">{L('GAP', 'CELAH')}</text>
        <path d="M170 292 Q192 280 214 292" fill="none" style={{ stroke: 'var(--fg)' }} strokeWidth="1" strokeDasharray="2 3" />
        {TICKS.map((x, i) => (
          <polygon key={x} points={`${x},293 ${x + 4.5},298 ${x},303 ${x - 4.5},298`} style={{ fill: i === 2 || i === 3 ? 'var(--fg)' : ink(0.7) }} />
        ))}
      </g>

      {/* legends */}
      <g>
        {legend.map(([k, label], i) => (
          <g key={k} transform={`translate(${34 + i * 58} 324)`}>
            <g style={{ transform: 'scale(.8)' }}><NodeShape k={k} r={4.2} stage={2} dim={false} /></g>
            <text x="10" y="3">{label}</text>
          </g>
        ))}
        {([['v', L('VERIFIED', 'FAKTA')], ['a', L('ALLEGED', 'KLAIM')], ['h', L('HYPOTHESIS', 'HIPOTESIS')]] as [Rel, string][]).map(([r, label], i) => (
          <g key={r}>
            <line x1={34 + i * 90} y1="341" x2={34 + i * 90 + 22} y2="341" style={relStyle(r, false)} />
            <text x={34 + i * 90 + 28} y="344">{label}</text>
          </g>
        ))}
      </g>

      {/* case vault + report */}
      <rect x="392" y="16" width="232" height="176" rx="10" className="mx-panel" />
      <text x="404" y="35">{L('CASE VAULT', 'BRANKAS KASUS')}</text>
      {rows.map((row, i) => (
        <text key={row} x="416" y={68 + i * 22} className="mx-fade" style={{ opacity: stage >= i && !done ? 1 : 0, transitionDelay: `${i * 40}ms` }}>{row}</text>
      ))}
      <rect x="404" y="46" width="208" height="134" rx="8" fill="none" style={{ stroke: ink(0.22), opacity: done ? 0 : 1 }} strokeDasharray="3 4" className="mx-fade" />
      <g className="mx-mv" style={{ transform: `translate(${done ? 0 : 56}px,0px)`, opacity: done ? 1 : 0 }}>
        <rect x="404" y="46" width="208" height="134" rx="8" style={{ fill: 'var(--fg)', stroke: 'var(--fg)' }} />
        <text x="416" y="66" className="b inv">{L('FINDINGS REPORT', 'LAPORAN TEMUAN')}</text>
        <text x="416" y="90" className="inv">{L('▸ Facts · claims · hypotheses', '▸ Fakta · klaim · hipotesis')}</text>
        <text x="416" y="110" className="inv">{L('▸ Every line cites a source', '▸ Tiap temuan bersumber')}</text>
        <text x="416" y="130" className="inv">{L('▸ Informs; never decides guilt', '▸ Membantu; tak memutus salah')}</text>
        <rect x="416" y="146" width="184" height="20" rx="10" fill="none" style={{ stroke: 'var(--bg)' }} strokeWidth="1" />
        <text x="508" y="159" className="mid sm inv">{L('ANALYST REVIEWED ✓', 'DITINJAU ANALIS ✓')}</text>
      </g>
      <g className="ivss-wire">
        <path className={done ? 'flow' : ''} d="M380 150C392 150 392 113 404 113" style={{ opacity: done ? 1 : 0 }} />
      </g>

      {/* trace */}
      <rect x="392" y="204" width="232" height="146" rx="10" className="mx-panel" />
      <text x="404" y="223">{L('EVIDENCE TRACE', 'JEJAK BUKTI')}</text>
      {trace.map((row, i) => (
        <g key={row} className="mx-fade" style={{ opacity: stage >= i ? 1 : 0.15 }}>
          <rect x="404" y={231 + i * 23} width="208" height="19" rx="4" style={{ fill: stage === i ? ink(0.12) : ink(0.04) }} />
          <text x="414" y={244 + i * 23} className={stage === i ? 'b' : ''}>{`0${i + 1}  ${stage === i ? '▸ ' : ''}${row}`}</text>
        </g>
      ))}
    </>
  )
}
