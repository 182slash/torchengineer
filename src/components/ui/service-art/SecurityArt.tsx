import { ink, tx, type SceneProps } from '../mechanism/shared'
import { SidePanels } from './parts'

/* Security — scope the assets, sweep them with a radar, flag findings, fix them, then watch the perimeter. */
const CX = 198, CY = 188
const NODES: { x: number; y: number; en: string; id: string; flag?: boolean }[] = [
  { x: 198, y: 188, en: 'DATABASE', id: 'DATABASE' },
  { x: 118, y: 118, en: 'WEB APP', id: 'APP WEB', flag: true },
  { x: 288, y: 112, en: 'API', id: 'API', flag: true },
  { x: 112, y: 264, en: 'STAFF PCs', id: 'PC STAF' },
  { x: 296, y: 262, en: 'WI-FI', id: 'WI-FI', flag: true },
  { x: 198, y: 70, en: 'CLOUD', id: 'CLOUD' },
  { x: 198, y: 308, en: 'BACKUP', id: 'BACKUP' },
]
const R = 142

export function SecurityArt({ stage, locale, reduce }: SceneProps) {
  const L = (en: string, id: string) => tx(locale, en, id)
  const found = stage >= 2, fixed = stage >= 3, watch = stage >= 4

  const panels = [
    [L('SCOPE', 'PETAKAN'), L('▸ List every asset in scope', '▸ Daftar semua aset dalam lingkup'), L('▸ Rules of engagement signed', '▸ Aturan pengujian disepakati'), L('▸ Test windows agreed', '▸ Jendela pengujian disepakati'), L('▸ Business risks ranked', '▸ Risiko bisnis diurutkan')],
    [L('TEST', 'UJI'), L('▸ Vulnerability scanning', '▸ Pemindaian kerentanan'), L('▸ Manual penetration testing', '▸ Uji penetrasi manual'), L('▸ Config + access review', '▸ Tinjau konfigurasi + akses'), L('▸ Evidence captured safely', '▸ Bukti dicatat dengan aman')],
    [L('REPORT', 'LAPORKAN'), L('▸ Findings ranked by risk', '▸ Temuan diurutkan per risiko'), L('▸ Plain-language explanation', '▸ Penjelasan bahasa sederhana'), L('▸ Proof + steps to reproduce', '▸ Bukti + langkah reproduksi'), L('▸ Fix guidance for each item', '▸ Panduan perbaikan tiap temuan')],
    [L('FIX', 'PERBAIKI'), L('▸ Patch + harden together', '▸ Patch + perkuat bersama'), L('▸ Priority: highest risk first', '▸ Prioritas: risiko tertinggi dulu'), L('▸ Re-test every fix', '▸ Uji ulang setiap perbaikan'), L('▸ Close findings with proof', '▸ Tutup temuan dengan bukti')],
    [L('MONITOR', 'PANTAU'), L('▸ Logs + alerts watched', '▸ Log + peringatan dipantau'), L('▸ Patch cadence kept', '▸ Jadwal patch dijaga'), L('▸ Team awareness training', '▸ Pelatihan kesadaran tim'), L('▸ Periodic re-testing', '▸ Uji ulang berkala')],
  ]
  const trace = [L('SCOPE THE ASSETS', 'PETAKAN ASET'), L('TEST SAFELY', 'UJI DENGAN AMAN'), L('REPORT FINDINGS', 'LAPORKAN TEMUAN'), L('FIX + RE-TEST', 'PERBAIKI + UJI ULANG'), L('MONITOR', 'PANTAU')]

  return (
    <>
      <rect x="16" y="16" width="364" height="334" rx="10" className="mx-panel" />

      {/* rings + scope boundary */}
      {[50, 96].map(r => <circle key={r} cx={CX} cy={CY} r={r} fill="none" style={{ stroke: ink(0.14) }} strokeWidth="1" />)}
      <circle cx={CX} cy={CY} r={R} fill="none" className="mx-fill" style={{ stroke: watch ? 'var(--fg)' : ink(0.5), strokeWidth: watch ? 1.6 : 1 }} strokeDasharray={watch ? undefined : '5 5'} />
      <line x1={CX - R} y1={CY} x2={CX + R} y2={CY} style={{ stroke: ink(0.1) }} /><line x1={CX} y1={CY - R} x2={CX} y2={CY + R} style={{ stroke: ink(0.1) }} />

      {/* radar sweep */}
      {stage === 1 && !reduce && (
        <g>
          <path d={`M${CX} ${CY} L${CX + R} ${CY} A${R} ${R} 0 0 0 ${CX + R * Math.cos(-0.7)} ${CY + R * Math.sin(-0.7)} Z`} style={{ fill: ink(0.12) }} />
          <line x1={CX} y1={CY} x2={CX + R} y2={CY} style={{ stroke: 'var(--fg)' }} strokeWidth="1.4" />
          <animateTransform attributeName="transform" type="rotate" from={`0 ${CX} ${CY}`} to={`360 ${CX} ${CY}`} dur="3.2s" repeatCount="indefinite" />
        </g>
      )}

      {/* links */}
      {NODES.slice(1).map((n, i) => (
        <line key={i} x1={CX} y1={CY} x2={n.x} y2={n.y} className="mx-fade" style={{ stroke: ink(0.3), opacity: stage >= 0 ? 1 : 0 }} strokeWidth="1" strokeDasharray="3 4" />
      ))}

      {/* assets */}
      {NODES.map((n, i) => {
        const flagged = n.flag && found && !fixed
        const ok = n.flag && fixed
        return (
          <g key={i}>
            <rect x={n.x - 26} y={n.y - 11} width="52" height="22" rx="4" className="mx-fill mx-pop"
              style={{ fill: flagged ? 'var(--fg)' : ok ? ink(0.12) : ink(0.05), stroke: flagged || ok ? 'var(--fg)' : ink(0.6), animationDelay: `${i * 0.12}s` }} strokeWidth="1" />
            <text x={n.x} y={n.y + 3} className={`mid sm ${flagged ? 'inv b' : ok ? 'b' : ''}`}>{L(n.en, n.id)}</text>
            {flagged && (
              <g transform={`translate(${n.x + 24} ${n.y - 12})`}>
                <circle r="6.5" style={{ fill: 'var(--bg)', stroke: 'var(--fg)' }} strokeWidth="1.2" />
                <text y="3" className="mid b sm">!</text>
                {!reduce && <circle r="6.5" fill="none" style={{ stroke: 'var(--fg)' }} strokeWidth="1"><animate attributeName="r" values="6.5;14" dur="1.6s" repeatCount="indefinite" /><animate attributeName="opacity" values=".8;0" dur="1.6s" repeatCount="indefinite" /></circle>}
              </g>
            )}
            {ok && (
              <g transform={`translate(${n.x + 24} ${n.y - 12})`}>
                <path d="M-5 -6 L0 -8 L5 -6 V0 C5 4 2 6 0 7 C-2 6 -5 4 -5 0Z" style={{ fill: 'var(--fg)' }} />
                <path d="M-2.2 0 L-0.6 1.8 L2.4 -2" fill="none" style={{ stroke: 'var(--bg)' }} strokeWidth="1.1" />
              </g>
            )}
          </g>
        )
      })}

      {/* blocked attempts */}
      {watch && !reduce && [[40, 50, 100, 98], [350, 60, 292, 112], [346, 322, 300, 270], [40, 316, 110, 264]].map(([x1, y1, x2, y2], i) => (
        <g key={i}>
          <circle r="3" style={{ fill: 'var(--fg)' }}>
            <animateMotion dur="2.6s" begin={`${i * 0.65}s`} repeatCount="indefinite" path={`M${x1} ${y1} L${(x1 + x2) / 2} ${(y1 + y2) / 2}`} keyPoints="0;1" keyTimes="0;1" calcMode="linear" />
            <animate attributeName="opacity" values="1;1;0" keyTimes="0;.85;1" dur="2.6s" begin={`${i * 0.65}s`} repeatCount="indefinite" />
          </circle>
        </g>
      ))}
      {watch && <text x={CX} y="342" className="mid sm b">{L('ATTEMPTS BLOCKED · ALERTS LOGGED', 'PERCOBAAN DIBLOKIR · PERINGATAN DICATAT')}</text>}
      {!watch && <text x={CX} y="342" className="mid sm">{stage === 0 ? L('SCOPE BOUNDARY', 'BATAS LINGKUP') : stage === 1 ? L('SAFE, AUTHORISED TESTING', 'PENGUJIAN AMAN + SAH') : stage === 2 ? L('3 FINDINGS RANKED BY RISK', '3 TEMUAN DIURUTKAN PER RISIKO') : L('FIXED · RE-TESTED', 'DIPERBAIKI · DIUJI ULANG')}</text>}

      <SidePanels stage={stage} panels={panels} trace={trace} traceTitle={L('ENGAGEMENT TRACE', 'JEJAK PENGUJIAN')} />
    </>
  )
}
