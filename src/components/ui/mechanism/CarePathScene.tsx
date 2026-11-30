import { ink, tx, type SceneProps } from './shared'

/* CarePath — clinic timetable. A request is matched to a free slot, capacity balances, reminders queue. */
const COLS = [214, 350, 486]
const CW = 128
const ROW0 = 70
const RH = 50
const HOURS = ['08:00', '09:00', '10:00', '11:00', '12:00']
// pre-booked cells [col,row]
const BOOKED: [number, number][] = [[0, 0], [1, 1], [2, 0], [0, 3], [1, 3], [2, 2], [0, 4]]
const isBooked = (c: number, r: number) => BOOKED.some(([bc, br]) => bc === c && br === r)

export function CarePathScene({ stage, locale, reduce }: SceneProps) {
  const L = (en: string, id: string) => tx(locale, en, id)
  const rooms = [L('ROOM 1', 'RUANG 1'), L('ROOM 2', 'RUANG 2'), L('ROOM 3', 'RUANG 3')]
  const load = stage >= 2 ? [0.62, 0.74, 0.5] : [0.62, 0.5, 0.5]
  const placed = stage >= 2
  const bx = placed ? 356 : 24
  const by = placed ? ROW0 + 2 * RH + 6 : 62

  return (
    <>
      {/* front desk */}
      <rect x="16" y="16" width="148" height="328" rx="14" className="mx-panel" />
      <text x="28" y="36">{L('FRONT DESK', 'FRONT DESK')}</text>
      {[L('Arrived · queue', 'Datang · antre'), L('Rooms + staff', 'Ruang + staf')].map((t, i) => (
        <g key={t} className="mx-fade" style={{ opacity: stage >= 1 ? 1 : 0.4 }}>
          <rect x="24" y={118 + i * 46} width="132" height="36" rx="18" fill="none" style={{ stroke: ink(0.4) }} strokeDasharray="1 3" strokeLinecap="round" strokeWidth="1.4" />
          <circle cx="40" cy={136 + i * 46} r="4" style={{ fill: ink(0.5) }} />
          <text x="52" y={139 + i * 46} className="sm">{t}</text>
        </g>
      ))}
      <text x="28" y="236">{L('REMINDER QUEUE', 'ANTREAN PENGINGAT')}</text>
      {[0, 1, 2].map(i => (
        <g key={i} className="mx-fade" style={{ opacity: stage >= 4 ? 1 : 0.18, transitionDelay: `${i * 120}ms` }}>
          <path d={`M36 ${262 + i * 24}a6 6 0 0 1 12 0v4h2v2H34v-2h2z`} style={{ fill: 'none', stroke: 'var(--fg)' }} strokeWidth="1.2" strokeLinejoin="round" />
          <rect x="58" y={259 + i * 24} width={[84, 66, 76][i]} height="6" rx="3" style={{ fill: ink(0.3) }} />
          <rect x="58" y={269 + i * 24} width={[48, 40, 52][i]} height="4" rx="2" style={{ fill: ink(0.15) }} />
        </g>
      ))}

      {/* timetable */}
      <rect x="176" y="16" width="448" height="328" rx="14" className="mx-panel" />
      <text x="190" y="36">{L('TODAY · CARE TEAM BOARD', 'HARI INI · DASBOR TIM')}</text>
      {COLS.map((x, c) => (
        <g key={x}>
          <text x={x + 4} y="56" className="b sm">{rooms[c]}</text>
          <rect x={x + 48} y="49" width="80" height="6" rx="3" style={{ fill: ink(0.12) }} />
          <rect x={x + 48} y="49" width="80" height="6" rx="3" className="mx-fill" style={{ fill: 'var(--fg)', transformBox: 'fill-box', transformOrigin: 'left center', transform: `scaleX(${stage >= 1 ? load[c] : 0})`, transition: 'transform .9s cubic-bezier(.2,.7,.2,1)' }} />
        </g>
      ))}
      {HOURS.map((h, r) => (
        <text key={h} x="184" y={ROW0 + r * RH + 28} className="sm">{h}</text>
      ))}
      {COLS.map((x, c) => HOURS.map((h, r) => {
        const booked = isBooked(c, r)
        const target = c === 1 && r === 2
        const scanning = stage === 1 && !booked
        return (
          <rect key={`${c}-${r}`} x={x} y={ROW0 + r * RH} width={CW} height={RH - 6} rx="8" className="mx-fill"
            style={{ fill: booked ? ink(0.12) : target && placed ? 'transparent' : 'transparent', stroke: booked ? ink(0.4) : scanning ? 'var(--fg)' : ink(0.2) }}
            strokeDasharray={booked ? undefined : '2 3'} strokeWidth={scanning ? 1.3 : 1} />
        )
      }))}
      {BOOKED.map(([c, r]) => (
        <g key={`b${c}${r}`}>
          <rect x={COLS[c] + 8} y={ROW0 + r * RH + 11} width={[70, 56, 64][(c + r) % 3]} height="6" rx="3" style={{ fill: ink(0.3) }} />
          <rect x={COLS[c] + 8} y={ROW0 + r * RH + 22} width={[40, 50, 34][(c + r) % 3]} height="4" rx="2" style={{ fill: ink(0.16) }} />
        </g>
      ))}
      {/* availability scan */}
      {stage === 1 && !reduce && (
        <rect x={COLS[0]} y={ROW0 - 2} width={COLS[2] + CW - COLS[0]} height="8" rx="4" style={{ fill: 'var(--fg)' }} opacity="0.25">
          <animate attributeName="y" values={`${ROW0 - 2};${ROW0 + 5 * RH - 14};${ROW0 - 2}`} dur="2.2s" repeatCount="indefinite" />
        </rect>
      )}

      {/* follow-up (dashed) */}
      <g className="mx-fade" style={{ opacity: stage >= 3 ? 1 : 0 }}>
        <rect x={COLS[2] + 6} y={ROW0 + 4 * RH + 6} width="116" height="38" rx="8" fill="none" style={{ stroke: 'var(--fg)' }} strokeWidth="1.3" strokeDasharray="4 3" transform={`translate(0 -6)`} />
        <text x={COLS[2] + 16} y={ROW0 + 4 * RH + 24} className="sm b">{L('FOLLOW-UP · +7 d', 'TINDAK LANJUT · +7 h')}</text>
      </g>

      {/* the request that becomes an appointment */}
      <g className="mx-mv" style={{ transform: `translate(${bx}px,${by}px)` }}>
        <rect width="116" height="38" rx="9" className="mx-fill" style={{ fill: 'var(--fg)', stroke: 'var(--bg)' }} />
        <text x="10" y="16" className="inv sm">{placed ? L('NEW · CHECK-UP', 'BARU · KONTROL') : L('NEW REQUEST', 'PERMINTAAN BARU')}</text>
        <text x="10" y="29" className="inv sm" style={{ fontWeight: 400 }}>{placed ? '10:00 · ROOM 2' : L('record matched ✓', 'data cocok ✓')}</text>
      </g>

      {/* reminder bells + staff override */}
      <g className="mx-fade" style={{ opacity: stage >= 4 ? 1 : 0 }}>
        <g transform={`translate(${356 + 100} ${ROW0 + 2 * RH + 14})`}>
          <path d="M0 0a5 5 0 0 1 10 0v4h2v2H-2V4h2z" style={{ fill: 'none', stroke: 'var(--bg)' }} strokeWidth="1.2" strokeLinejoin="round" />
        </g>
        <rect x="442" y="326" width="170" height="14" rx="7" style={{ fill: 'none', stroke: 'var(--fg)' }} />
        <text x="527" y="336" className="mid sm b">{L('STAFF CAN OVERRIDE ✎', 'STAF DAPAT MENGUBAH ✎')}</text>
      </g>
    </>
  )
}
