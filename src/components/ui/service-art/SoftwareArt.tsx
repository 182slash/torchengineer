import { ink, tx, type SceneProps } from '../mechanism/shared'
import { SidePanels } from './parts'

/* Software — needs become a screen, the screen becomes code, a pipeline gates it, a staged rollout ships it. */
const CODE: [number, number][] = [[0, 78], [14, 112], [14, 92], [28, 120], [14, 64], [0, 44], [0, 100], [14, 82]]
const GATES = [['BUILD', 'BUILD'], ['UNIT TESTS', 'UJI UNIT'], ['E2E', 'UJI E2E'], ['DEPLOY', 'RILIS']]

export function SoftwareArt({ stage, locale, reduce }: SceneProps) {
  const L = (en: string, id: string) => tx(locale, en, id)
  const built = stage >= 2, tested = stage >= 3, shipped = stage >= 4

  const panels = [
    [L('DISCOVER', 'PAHAMI'), L('▸ Interview the people who use it', '▸ Wawancara para pengguna'), L('▸ Write the needs down', '▸ Tuliskan kebutuhannya'), L('▸ Agree what "done" means', '▸ Sepakati arti "selesai"'), L('▸ Cut scope to a first release', '▸ Pangkas ke rilis pertama')],
    [L('DESIGN', 'RANCANG'), L('▸ Sketch the key screens', '▸ Sketsa layar utama'), L('▸ Click-through prototype', '▸ Prototipe yang bisa diklik'), L('▸ Data model + API outline', '▸ Model data + garis besar API'), L('▸ Review with real users', '▸ Tinjau bersama pengguna')],
    [L('BUILD', 'BANGUN'), L('▸ Small, reviewed increments', '▸ Tahap kecil yang ditinjau'), L('▸ Demo every sprint', '▸ Demo tiap sprint'), L('▸ Clean, documented code', '▸ Kode bersih dan terdokumentasi'), L('▸ You see progress weekly', '▸ Kemajuan terlihat tiap minggu')],
    [L('TEST', 'UJI'), L('▸ Automated tests on each change', '▸ Uji otomatis tiap perubahan'), L('▸ Real-device + browser checks', '▸ Cek perangkat + browser nyata'), L('▸ Security + load review', '▸ Tinjauan keamanan + beban'), L('▸ Fix before it ships', '▸ Perbaiki sebelum rilis')],
    [L('RELEASE', 'RILIS'), L('▸ Staged rollout, small to all', '▸ Rilis bertahap, kecil ke semua'), L('▸ Rollback plan ready', '▸ Rencana rollback siap'), L('▸ Team trained + handed over', '▸ Tim dilatih + serah terima'), L('▸ Support + roadmap continue', '▸ Dukungan + peta jalan lanjut')],
  ]
  const trace = [L('DISCOVER NEEDS', 'PAHAMI KEBUTUHAN'), L('DESIGN THE FLOW', 'RANCANG ALUR'), L('BUILD IN INCREMENTS', 'BANGUN BERTAHAP'), L('TEST EVERYTHING', 'UJI MENYELURUH'), L('RELEASE + SUPPORT', 'RILIS + DUKUNGAN')]

  return (
    <>
      <rect x="16" y="16" width="364" height="334" rx="10" className="mx-panel" />

      {/* needs */}
      {[0, 1, 2].map(i => (
        <g key={i} className="mx-fade" style={{ opacity: stage === 0 ? 1 : 0.28 }}>
          <rect x="30" y={36 + i * 44} width="106" height="36" rx="5" className="mx-pop" style={{ fill: ink(0.06), stroke: ink(0.6), animationDelay: `${i * 0.25}s` }} strokeWidth="1" />
          <text x="40" y={50 + i * 44} className="sm">{L('NEED', 'KEBUTUHAN')} 0{i + 1}</text>
          <path d={`M40 ${60 + i * 44}H${96 + i * 14}`} style={{ stroke: ink(0.45) }} strokeWidth="2" strokeLinecap="round" />
          {stage === 0 && !reduce && <animate attributeName="opacity" values="1;.55;1" dur="2.4s" begin={`${i * 0.4}s`} repeatCount="indefinite" />}
        </g>
      ))}

      {/* screen: wireframe → built */}
      <rect x="150" y="36" width="210" height="134" rx="6" className="mx-fill" style={{ fill: ink(built ? 0.04 : 0.015), stroke: stage >= 1 ? 'var(--fg)' : ink(0.2) }} strokeWidth="1" />
      <g className="mx-fade" style={{ opacity: stage >= 1 ? 1 : 0 }}>
        {[[158, 60, 40, 102], [206, 60, 146, 30], [206, 98, 68, 64], [282, 98, 70, 64]].map(([x, y, w, h], i) => (
          <rect key={i} x={x} y={y} width={w} height={h} rx="3" className="mx-fill" style={{ fill: built ? ink(0.1 + (i % 2) * 0.05) : 'transparent', stroke: ink(built ? 0.55 : 0.4), transitionDelay: `${i * 90}ms` }} strokeWidth="1" strokeDasharray={built ? undefined : '3 3'} />
        ))}
        <circle cx="160" cy="45" r="2" style={{ fill: ink(0.6) }} /><circle cx="167" cy="45" r="2" style={{ fill: ink(0.4) }} /><circle cx="174" cy="45" r="2" style={{ fill: ink(0.3) }} />
      </g>
      <g className="mx-fade" style={{ opacity: shipped ? 1 : 0 }}>
        <rect x="312" y="40" width="42" height="12" rx="6" style={{ fill: 'var(--fg)' }} />
        <text x="333" y="49" className="mid sm inv b">v1.0 LIVE</text>
      </g>

      {/* code editor */}
      <rect x="30" y="182" width="192" height="156" rx="6" style={{ fill: ink(0.03), stroke: ink(0.4) }} strokeWidth="1" />
      <text x="42" y="198" className="sm">app/</text>
      {CODE.map(([ind, w], i) => (
        <path key={i} d={`M${42 + ind} ${216 + i * 14}H${42 + ind + w}`} pathLength={1} className="mx-draw" strokeLinecap="round"
          style={{ stroke: 'var(--fg)', strokeDasharray: 1, strokeDashoffset: built ? 0 : 1, opacity: built ? 0.6 : 0, transitionDelay: `${i * 110}ms` }} strokeWidth="2.2" />
      ))}
      {stage === 2 && !reduce && (
        <rect x="150" y="256" width="6" height="2.4" style={{ fill: 'var(--fg)' }}>
          <animate attributeName="opacity" values="1;0;1" dur="0.9s" repeatCount="indefinite" />
        </rect>
      )}

      {/* pipeline */}
      <rect x="236" y="182" width="130" height="156" rx="6" style={{ fill: ink(0.03), stroke: ink(0.4) }} strokeWidth="1" />
      <text x="248" y="198" className="sm">PIPELINE</text>
      <path d="M246 210 V288" style={{ stroke: ink(0.2) }} strokeWidth="1" strokeDasharray="2 3" />
      {GATES.map(([en, id], i) => {
        const on = tested && !(i === 3 && !shipped)
        return (
          <g key={en}>
            <rect x="256" y={204 + i * 26} width="100" height="20" rx="4" className="mx-fill" style={{ fill: on ? (i === 3 ? 'var(--fg)' : ink(0.1)) : ink(0.03), stroke: on ? 'var(--fg)' : ink(0.35), transitionDelay: `${i * 300}ms` }} strokeWidth="1" />
            <text x="264" y={217 + i * 26} className={`sm ${i === 3 && on ? 'inv b' : ''}`}>{L(en, id)}</text>
            <g className="mx-fade" style={{ opacity: on ? 1 : 0, transitionDelay: `${i * 300}ms` }}>
              <path d={`M340 ${214 + i * 26}L343 ${217 + i * 26}L349 ${210 + i * 26}`} fill="none" style={{ stroke: i === 3 ? 'var(--bg)' : 'var(--fg)' }} strokeWidth="1.4" strokeLinecap="round" />
            </g>
          </g>
        )
      })}
      {tested && !reduce && !shipped && (
        <circle r="2.6" style={{ fill: 'var(--fg)' }}>
          <animateMotion dur="2.2s" repeatCount="indefinite" path="M246 204 V288" />
        </circle>
      )}
      <text x="248" y="318" className="sm">{L('ROLLOUT', 'PERILISAN')}</text>
      <rect x="246" y="324" width="110" height="7" rx="3.5" style={{ fill: ink(0.14) }} />
      <rect x="246" y="324" width="110" height="7" rx="3.5" className="ivss-fill" style={{ transform: `scaleX(${shipped ? 1 : 0})`, transitionDuration: '1.6s' }} />

      <SidePanels stage={stage} panels={panels} trace={trace} traceTitle={L('PROJECT TRACE', 'JEJAK PROYEK')} />
    </>
  )
}
