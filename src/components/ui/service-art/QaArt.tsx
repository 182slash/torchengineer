import { ink, tx, type SceneProps } from '../mechanism/shared'
import { SidePanels } from './parts'

/* QA — a plan becomes a test matrix, a defect is caught, the fix is re-run everywhere, the release gate opens. */
const COLS = 7, ROWS = 5, CW = 24, GAP = 4, X0 = 170, Y0 = 44
const BUG = { c: 4, r: 2 }
const PLAN = [['Login', 'Login'], ['Checkout', 'Checkout'], ['Reports', 'Laporan'], ['Mobile', 'Seluler'], ['Security', 'Keamanan']]

export function QaArt({ stage, locale, reduce }: SceneProps) {
  const L = (en: string, id: string) => tx(locale, en, id)
  const run = stage >= 1, caught = stage === 2, regress = stage >= 3, open = stage >= 4

  const panels = [
    [L('PLAN', 'RENCANA'), L('▸ Risks + critical journeys', '▸ Risiko + alur kritis'), L('▸ Test cases written', '▸ Kasus uji ditulis'), L('▸ Devices + browsers chosen', '▸ Perangkat + browser dipilih'), L('▸ Exit criteria agreed', '▸ Kriteria selesai disepakati')],
    [L('EXECUTE', 'EKSEKUSI'), L('▸ Automated suites on each build', '▸ Uji otomatis tiap build'), L('▸ Manual + exploratory passes', '▸ Uji manual + eksploratif'), L('▸ Cross-device checks', '▸ Cek lintas perangkat'), L('▸ Results logged live', '▸ Hasil dicatat langsung')],
    [L('CATCH', 'TANGKAP'), L('▸ Defect isolated + reproduced', '▸ Cacat diisolasi + direproduksi'), L('▸ Steps, logs + screenshots', '▸ Langkah, log + tangkapan layar'), L('▸ Severity set with you', '▸ Tingkat keparahan disepakati'), L('▸ Sent to the developers', '▸ Dikirim ke pengembang')],
    [L('REGRESS', 'REGRESI'), L('▸ Fix verified in place', '▸ Perbaikan diverifikasi'), L('▸ Full suite re-run', '▸ Seluruh uji dijalankan ulang'), L('▸ Nothing else broke', '▸ Tidak ada yang rusak lagi'), L('▸ Test added to the suite', '▸ Uji ditambahkan ke rangkaian')],
    [L('RELEASE', 'RILIS'), L('▸ Exit criteria checked', '▸ Kriteria selesai dicek'), L('▸ Go / no-go with evidence', '▸ Go / no-go berbasis bukti'), L('▸ Smoke tests after deploy', '▸ Smoke test setelah rilis'), L('▸ Report + regression pack', '▸ Laporan + paket regresi')],
  ]
  const trace = [L('PLAN THE TESTS', 'RENCANAKAN UJI'), L('EXECUTE', 'EKSEKUSI'), L('CATCH DEFECTS', 'TANGKAP CACAT'), L('REGRESSION RE-RUN', 'REGRESI ULANG'), L('RELEASE GATE', 'GERBANG RILIS')]

  return (
    <>
      <rect x="16" y="16" width="364" height="334" rx="10" className="mx-panel" />

      {/* plan */}
      {PLAN.map(([en, id], i) => (
        <g key={en} className="mx-fade" style={{ opacity: stage === 0 ? 1 : 0.35 }}>
          <rect x="30" y={44 + i * 32} width="12" height="12" rx="2" style={{ fill: run ? 'var(--fg)' : 'transparent', stroke: 'var(--fg)', transition: 'fill .4s', transitionDelay: `${i * 120}ms` }} strokeWidth="1" />
          {run && <path d={`M33 ${50 + i * 32} L36 ${53 + i * 32} L40 ${47 + i * 32}`} fill="none" style={{ stroke: 'var(--bg)' }} strokeWidth="1.3" strokeLinecap="round" />}
          <text x="50" y={54 + i * 32}>{L(en, id)}</text>
          <path d={`M50 ${61 + i * 32}H${110 - (i % 3) * 12}`} style={{ stroke: ink(0.25) }} strokeWidth="1.4" strokeLinecap="round" />
        </g>
      ))}

      {/* matrix */}
      {Array.from({ length: ROWS * COLS }, (_, n) => {
        const c = n % COLS, r = Math.floor(n / COLS)
        const x = X0 + c * (CW + GAP), y = Y0 + r * (CW + GAP)
        const isBug = c === BUG.c && r === BUG.r
        const bad = isBug && stage === 2
        const done = run && !(isBug && stage < 2)
        return (
          <g key={n}>
            <rect x={x} y={y} width={CW} height={CW} rx="4" className="mx-fill"
              style={{ fill: bad ? 'var(--fg)' : done ? ink(0.12) : ink(0.03), stroke: bad || done ? 'var(--fg)' : ink(0.3), transitionDelay: `${(c + r) * 60}ms` }} strokeWidth="1" strokeDasharray={bad ? '2 2' : undefined} />
            <g className="mx-fade" style={{ opacity: done ? 1 : 0, transitionDelay: `${(c + r) * 60 + 200}ms` }}>
              {bad
                ? <text x={x + CW / 2} y={y + CW / 2 + 3} className="mid inv b">×</text>
                : <path d={`M${x + 7} ${y + 12} L${x + 11} ${y + 16} L${x + 18} ${y + 8}`} fill="none" style={{ stroke: 'var(--fg)' }} strokeWidth="1.3" strokeLinecap="round" />}
            </g>
          </g>
        )
      })}
      {stage === 1 && !reduce && (
        <rect y={Y0 - 4} width="3" height={ROWS * (CW + GAP) + 4} style={{ fill: 'var(--fg)', opacity: 0.7 }}>
          <animate attributeName="x" values={`${X0 - 4};${X0 + COLS * (CW + GAP)};${X0 - 4}`} dur="3s" repeatCount="indefinite" />
        </rect>
      )}
      {regress && !open && !reduce && (
        <rect y={Y0 - 4} width="3" height={ROWS * (CW + GAP) + 4} style={{ fill: 'var(--fg)', opacity: 0.7 }}>
          <animate attributeName="x" values={`${X0 - 4};${X0 + COLS * (CW + GAP)};${X0 - 4}`} dur="2.4s" repeatCount="indefinite" />
        </rect>
      )}
      {/* defect callout */}
      <g className="mx-fade" style={{ opacity: caught ? 1 : 0 }}>
        <path d={`M${X0 + BUG.c * (CW + GAP) + CW / 2} ${Y0 + BUG.r * (CW + GAP) + CW} V${Y0 + ROWS * (CW + GAP) + 10}`} style={{ stroke: 'var(--fg)' }} strokeWidth="1" strokeDasharray="3 3" />
        <rect x="236" y="204" width="124" height="20" rx="10" style={{ fill: 'var(--fg)' }} />
        <text x="298" y="217" className="mid sm inv b">{L('DEFECT FOUND · CHECKOUT', 'CACAT DITEMUKAN · CHECKOUT')}</text>
      </g>
      <g className="mx-fade" style={{ opacity: regress && !open ? 1 : 0 }}>
        <text x="266" y="217" className="mid sm b">{L('FIXED · ALL GREEN', 'DIPERBAIKI · SEMUA HIJAU')}</text>
      </g>

      {/* release gate */}
      <text x="30" y="246" className="sm">{L('RELEASE GATE', 'GERBANG RILIS')}</text>
      <line x1="30" y1="290" x2="366" y2="290" style={{ stroke: ink(0.25) }} strokeWidth="1" strokeDasharray="3 4" />
      <rect x="200" y={open ? 258 : 258} width="10" height="32" className="mx-mv" style={{ fill: 'var(--fg)', transform: `translateY(${open ? -26 : 0}px)` }} />
      <rect x="200" y="290" width="10" height="32" className="mx-mv" style={{ fill: 'var(--fg)', transform: `translateY(${open ? 26 : 0}px)` }} />
      {[0, 1, 2].map(i => (
        <rect key={i} x={50 + i * 24} y="282" width="14" height="14" rx="3" style={{ fill: ink(0.1), stroke: 'var(--fg)' }} strokeWidth="1" />
      ))}
      {open && !reduce && [0, 1, 2].map(i => (
        <rect key={i} x="-7" y="-7" width="14" height="14" rx="3" style={{ fill: 'var(--fg)' }}>
          <animateMotion dur="3s" begin={`${i * 0.9}s`} repeatCount="indefinite" path="M57 289 H340" />
        </rect>
      ))}
      <g className="mx-fade" style={{ opacity: open ? 1 : 0 }}>
        <text x="300" y="320" className="mid sm b">{L('RELEASE APPROVED ✓', 'RILIS DISETUJUI ✓')}</text>
      </g>
      <g className="mx-fade" style={{ opacity: open ? 0 : 1 }}>
        <text x="200" y="338" className="mid sm">{L('GATE CLOSED UNTIL EXIT CRITERIA PASS', 'GERBANG TERTUTUP SAMPAI KRITERIA TERPENUHI')}</text>
      </g>

      <SidePanels stage={stage} panels={panels} trace={trace} traceTitle={L('TEST TRACE', 'JEJAK PENGUJIAN')} />
    </>
  )
}
