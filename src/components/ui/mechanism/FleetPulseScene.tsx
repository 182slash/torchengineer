import { ink, tx, type SceneProps } from './shared'

/* FleetPulse — street map. GPS pings, orders pinned, best route chosen, vehicles drive, dispatcher reviews. */
const HROADS = [60, 130, 230, 300]
const VROADS = [60, 170, 260, 340]
const ROADS = [...HROADS.map(y => `M24 ${y}H416`), ...VROADS.map(x => `M${x} 24V336`)].join(' ')

type V = { id: string; start: [number, number]; best: string; alt?: string; dest: [number, number]; to: string }
const VEHICLES: V[] = [
  { id: 'VH-01', start: [60, 300], best: 'M60 300H170V130', dest: [170, 130], to: 'D3' },
  { id: 'VH-02', start: [60, 130], best: 'M60 130H260V60H340', alt: 'M60 130V60H340', dest: [340, 60], to: 'D1' },
  { id: 'VH-03', start: [260, 300], best: 'M260 300H340V230', alt: 'M260 300V230H340', dest: [340, 230], to: 'D2' },
]
const ETA = ['14:20', '14:35', '14:50']

export function FleetPulseScene({ stage, locale, reduce }: SceneProps) {
  const L = (en: string, id: string) => tx(locale, en, id)
  const moving = stage >= 3 && !reduce

  return (
    <>
      {/* map */}
      <rect x="16" y="16" width="408" height="328" rx="10" className="mx-panel" />
      <path d={ROADS} fill="none" style={{ stroke: ink(0.09) }} strokeWidth="9" />
      <path d={ROADS} fill="none" style={{ stroke: ink(0.28) }} strokeWidth="0.8" strokeDasharray="3 5" />
      <rect x="50" y="290" width="20" height="20" rx="3" style={{ fill: ink(0.14), stroke: ink(0.6) }} />
      <text x="28" y="330" className="sm">{L('DEPOT', 'DEPO')}</text>
      <text x="28" y="34" className="sm">{L('LIVE FLEET MAP', 'PETA ARMADA LANGSUNG')}</text>

      {/* order pins */}
      {VEHICLES.map(v => (
        <g key={v.to} className="mx-fade" style={{ opacity: stage >= 1 ? 1 : 0 }}>
          <circle cx={v.dest[0]} cy={v.dest[1]} r="8" fill="none" style={{ stroke: 'var(--fg)' }} strokeWidth="1.2" />
          <circle cx={v.dest[0]} cy={v.dest[1]} r="3" style={{ fill: 'var(--fg)' }} />
          <text x={v.dest[0] + 11} y={v.dest[1] - 8} className="b sm">{v.to}</text>
        </g>
      ))}

      {/* candidate routes */}
      {VEHICLES.filter(v => v.alt).map(v => (
        <path key={`alt-${v.id}`} d={v.alt} fill="none" className="mx-fade" style={{ stroke: ink(0.5), opacity: stage === 2 ? 1 : 0 }} strokeWidth="1.4" strokeDasharray="4 4" />
      ))}
      {VEHICLES.map(v => (
        <path key={`best-${v.id}`} d={v.best} fill="none" pathLength={1} className="mx-draw" style={{ stroke: 'var(--fg)', opacity: stage >= 2 ? 1 : 0 }} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="1" strokeDashoffset={stage >= 2 ? 0 : 1} />
      ))}
      <g className="mx-fade" style={{ opacity: stage === 2 ? 1 : 0 }}>
        <rect x="132" y="115" width="38" height="13" rx="6.5" style={{ fill: 'var(--fg)' }} />
        <text x="151" y="124.5" className="inv mid sm">{L('BEST', 'TERBAIK')}</text>
        <rect x="132" y="38" width="38" height="13" rx="6.5" style={{ fill: 'var(--bg)', stroke: ink(0.6) }} />
        <text x="151" y="47.5" className="mid sm">{L('ALT', 'ALT')}</text>
      </g>

      {/* vehicles: pings → driving */}
      {VEHICLES.map((v, i) => (
        <g key={`${v.id}-${moving}`} transform={moving ? undefined : `translate(${v.start[0]} ${v.start[1]})`}>
          {moving && <animateMotion path={v.best} dur={`${6 + i}s`} repeatCount="indefinite" calcMode="linear" />}
          {!reduce && (
            <circle r="5" fill="none" style={{ stroke: 'var(--fg)' }} strokeWidth="1">
              <animate attributeName="r" from="5" to="17" dur="1.8s" begin={`${i * 0.5}s`} repeatCount="indefinite" />
              <animate attributeName="opacity" from="0.7" to="0" dur="1.8s" begin={`${i * 0.5}s`} repeatCount="indefinite" />
            </circle>
          )}
          <rect x="-5.5" y="-5.5" width="11" height="11" rx="3.5" style={{ fill: 'var(--fg)', stroke: 'var(--bg)' }} strokeWidth="1.5" />
          <text x="9" y="-8" className="sm b">{v.id}</text>
        </g>
      ))}

      {/* dispatch desk */}
      <rect x="436" y="16" width="188" height="328" rx="10" className="mx-panel" />
      <text x="448" y="35">{L('DISPATCH DESK', 'MEJA DISPATCH')}</text>
      {VEHICLES.map((v, i) => {
        const y = 48 + i * 62
        const flagged = stage >= 4 && i === 1
        return (
          <g key={v.id}>
            <rect x="448" y={y} width="164" height="54" rx="8" className="mx-fill" style={{ fill: flagged ? ink(0.1) : ink(0.03), stroke: flagged ? 'var(--fg)' : ink(0.25) }} />
            <text x="458" y={y + 20} className="b">{v.id}</text>
            <text x="458" y={y + 38} className="sm">{`DEPOT → ${v.to}`}</text>
            <rect x="548" y={y + 9} width="56" height="18" rx="9" fill="none" className="mx-fill" style={{ stroke: stage >= 3 ? 'var(--fg)' : ink(0.3) }} />
            <text x="576" y={y + 21} className="mid sm">{stage >= 3 ? ETA[i] : '-'}</text>
            <text x="604" y={y + 44} className="sm mx-fade" style={{ opacity: stage >= 3 ? 1 : 0 }} textAnchor="end">{i === 1 ? L('REROUTED', 'DIALIHKAN') : L('ON TIME', 'TEPAT WAKTU')}</text>
          </g>
        )
      })}
      <g className="mx-fade" style={{ opacity: stage >= 4 ? 1 : 0 }}>
        <rect x="448" y="240" width="164" height="26" rx="13" fill="none" style={{ stroke: 'var(--fg)' }} />
        <text x="530" y="256" className="mid sm b">{L('OVERRIDE ROUTE ›', 'UBAH RUTE ›')}</text>
        <rect x="448" y="282" width="164" height="50" rx="8" style={{ fill: 'var(--fg)' }} />
        <text x="460" y="302" className="inv sm">{L('→ ETA SENT TO 3 CUSTOMERS', '→ ETA DIKIRIM KE 3 PELANGGAN')}</text>
        <text x="460" y="318" className="inv sm">{L('DISPATCHER IN CONTROL', 'DISPATCHER MENGENDALIKAN')}</text>
      </g>
    </>
  )
}
