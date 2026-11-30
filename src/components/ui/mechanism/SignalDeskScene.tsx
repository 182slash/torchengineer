import { ink, tx, type SceneProps } from './shared'

/* SignalDesk — radar. Scattered events sweep in, correlated ones pull together into one incident. */
const CX = 190
const CY = 186
const CLUSTER: [number, number] = [250, 162]

type Blip = { s: [number, number]; c?: [number, number]; shape: 'o' | 's' | 't' }
const BLIPS: Blip[] = [
  { s: [262, 118], c: [246, 146], shape: 'o' },
  { s: [118, 126], c: [264, 160], shape: 's' },
  { s: [282, 222], c: [250, 176], shape: 't' },
  { s: [96, 214], c: [234, 162], shape: 'o' },
  { s: [212, 76], shape: 's' },
  { s: [150, 276], shape: 't' },
  { s: [246, 276], shape: 'o' },
  { s: [128, 170], shape: 's' },
]
const LINKS: [number, number][] = [[0, 1], [1, 2], [2, 3], [3, 0]]

function Shape({ k, fill }: { k: Blip['shape']; fill: string }) {
  if (k === 'o') return <circle r="4" style={{ fill }} />
  if (k === 's') return <rect x="-4" y="-4" width="8" height="8" style={{ fill }} />
  return <polygon points="0,-5 5,4 -5,4" style={{ fill }} />
}

export function SignalDeskScene({ stage, locale, reduce }: SceneProps) {
  const L = (en: string, id: string) => tx(locale, en, id)
  const trace = [
    L('EVENTS RECEIVED', 'PERISTIWA DITERIMA'),
    L('SIGNALS CORRELATED', 'SINYAL DIKORELASIKAN'),
    L('SEVERITY SET', 'TINGKAT DITETAPKAN'),
    L('ROUTED · AWAIT ACK', 'DIALIHKAN · TUNGGU ACK'),
  ]
  const lines = [
    L('4 events · 3 sources', '4 peristiwa · 3 sumber'),
    L('Owner + runbook attached', 'PIC + panduan terlampir'),
    L('Audit trail started', 'Jejak audit dimulai'),
  ]
  const acked = stage >= 4
  const cardInk = acked ? 'inv' : ''

  return (
    <>
      {/* radar field */}
      <g>
        {[50, 100, 150].map(r => (
          <circle key={r} cx={CX} cy={CY} r={r} fill="none" style={{ stroke: ink(0.2) }} strokeWidth="1" />
        ))}
        <path d={`M${CX - 150} ${CY}H${CX + 150} M${CX} ${CY - 150}V${CY + 150}`} style={{ stroke: ink(0.12), fill: 'none' }} strokeDasharray="2 5" />
        <circle cx={CX} cy={CY} r="2.5" style={{ fill: 'var(--fg)' }} />
        <g>
          <path d={`M${CX} ${CY}L${CX + 150} ${CY}A150 150 0 0 0 ${(CX + 150 * Math.cos(0.61)).toFixed(1)} ${(CY - 150 * Math.sin(0.61)).toFixed(1)}Z`} style={{ fill: ink(0.09) }} />
          <line x1={CX} y1={CY} x2={CX + 150} y2={CY} style={{ stroke: 'var(--fg)' }} strokeWidth="1.2" opacity="0.7" />
          {!reduce && <animateTransform attributeName="transform" type="rotate" from={`0 ${CX} ${CY}`} to={`360 ${CX} ${CY}`} dur="5s" repeatCount="indefinite" />}
        </g>
      </g>

      {/* correlation links, ring, severity chip */}
      <g className="mx-fade" style={{ opacity: stage >= 1 ? 1 : 0 }}>
        {LINKS.map(([a, b], i) => (
          <line key={i} x1={BLIPS[a].c![0]} y1={BLIPS[a].c![1]} x2={BLIPS[b].c![0]} y2={BLIPS[b].c![1]} style={{ stroke: 'var(--fg)' }} strokeWidth="1" strokeDasharray="2 3" />
        ))}
      </g>
      <circle className="mx-fade" cx={CLUSTER[0]} cy={CLUSTER[1]} r="30" fill="none" style={{ stroke: 'var(--fg)', opacity: stage === 1 ? 0.8 : 0 }} strokeWidth="1" strokeDasharray="3 4" />
      <circle className="mx-fade" cx={CLUSTER[0]} cy={CLUSTER[1]} r="30" fill="none" style={{ stroke: 'var(--fg)', opacity: stage >= 2 ? 1 : 0 }} strokeWidth="1.6" />
      {stage >= 2 && !reduce && (
        <circle cx={CLUSTER[0]} cy={CLUSTER[1]} r="30" fill="none" style={{ stroke: 'var(--fg)' }} strokeWidth="1">
          <animate attributeName="r" from="30" to="52" dur="2s" repeatCount="indefinite" />
          <animate attributeName="opacity" from="0.6" to="0" dur="2s" repeatCount="indefinite" />
        </circle>
      )}
      <g className="mx-fade" style={{ opacity: stage >= 2 ? 1 : 0 }}>
        <rect x="262" y="112" width="52" height="16" rx="8" style={{ fill: 'var(--fg)' }} />
        <text x="288" y="123" className="inv mid sm">{L('SEV 1', 'SEV 1')}</text>
      </g>

      {/* blips */}
      {BLIPS.map((b, i) => {
        const member = !!b.c
        const [x, y] = member && stage >= 1 ? b.c! : b.s
        return (
          <g key={i} className="mx-mv" style={{ transform: `translate(${x}px,${y}px)`, opacity: stage >= 2 && !member ? 0.18 : 1, transitionDelay: `${i * 60}ms` }}>
            <Shape k={b.shape} fill={member ? 'var(--fg)' : ink(0.45)} />
          </g>
        )
      })}

      {/* source legend */}
      <g>
        <g transform="translate(34 350)"><Shape k="o" fill={ink(0.6)} /></g>
        <text x="44" y="353">{L('LOGS', 'LOG')}</text>
        <g transform="translate(96 350)"><Shape k="s" fill={ink(0.6)} /></g>
        <text x="106" y="353">{L('UPTIME', 'UPTIME')}</text>
        <g transform="translate(168 350)"><Shape k="t" fill={ink(0.6)} /></g>
        <text x="178" y="353">{L('SECURITY', 'KEAMANAN')}</text>
      </g>

      {/* response queue */}
      <rect x="392" y="16" width="232" height="176" rx="10" className="mx-panel" />
      <text x="404" y="35">{L('RESPONSE QUEUE', 'ANTREAN RESPONS')}</text>
      <rect x="404" y="46" width="208" height="134" rx="8" fill="none" style={{ stroke: ink(0.22), opacity: stage < 3 ? 1 : 0 }} strokeDasharray="3 4" className="mx-fade" />
      <g className="mx-mv" style={{ transform: `translate(${stage >= 3 ? 0 : 56}px,0px)`, opacity: stage >= 3 ? 1 : 0 }}>
        <rect x="404" y="46" width="208" height="134" rx="8" className="mx-fill" style={{ fill: acked ? 'var(--fg)' : ink(0.07), stroke: acked ? 'var(--fg)' : ink(0.55) }} />
        <text x="416" y="66" className={`b ${cardInk}`}>{L('INCIDENT BRIEF', 'RINGKASAN INSIDEN')}</text>
        {lines.map((l, i) => (
          <text key={l} x="416" y={90 + i * 20} className={cardInk}>{`▸ ${l}`}</text>
        ))}
        <rect x="416" y="146" width="184" height="20" rx="10" fill="none" style={{ stroke: acked ? 'var(--bg)' : 'var(--fg)' }} strokeWidth="1" />
        <text x="508" y="159" className={`mid sm ${acked ? 'inv' : 'b'}`}>{acked ? L('ACKNOWLEDGED ✓', 'DIKONFIRMASI ✓') : L('AWAITING HUMAN ACK', 'MENUNGGU KONFIRMASI')}</text>
      </g>
      <g className="ivss-wire">
        <path className={stage >= 3 ? 'flow' : ''} d="M280 160C340 160 350 113 404 113" style={{ opacity: stage >= 3 ? 1 : 0 }} />
      </g>

      {/* trace */}
      <rect x="392" y="204" width="232" height="140" rx="10" className="mx-panel" />
      <text x="404" y="223">{L('EVENT TRACE', 'JEJAK PERISTIWA')}</text>
      {trace.map((t, i) => (
        <g key={t} className="mx-fade" style={{ opacity: stage >= i ? 1 : 0.15 }}>
          <rect x="404" y={234 + i * 25} width="208" height="19" rx="4" style={{ fill: stage === i ? ink(0.12) : ink(0.04) }} />
          <text x="414" y={247 + i * 25} className={stage === i ? 'b' : ''}>{`0${i + 1}  ${stage === i ? '▸ ' : ''}${t}`}</text>
        </g>
      ))}
    </>
  )
}
