import { ink, tx, type SceneProps } from '../mechanism/shared'

/*
 * Cloud & DevOps — inventory an on-prem rack, lift workloads into the cloud in a wave, wire a CI/CD
 * pipeline into it, let instances follow a load curve, then watch uptime and spend against a budget.
 * Stage 0 assess · 1 migrate · 2 automate · 3 scale · 4 observe.
 */
const UNITS = ['APP', 'DB', 'FILES', 'MAIL', 'LEGACY']
const UY = (i: number) => 62 + i * 40
const SLOT_X = [210, 258, 306]
const SLOT_Y = [150, 188]
const LOAD = 'M208 112 C224 74 240 74 256 102 S290 134 306 96 S340 76 356 100'
const BEAT = 'M44 292 H70 L78 276 L88 306 L98 284 L106 292 H132 L140 278 L150 304 L158 288 H190'
const PIPE = 'M40 295 H267 V228'

export function CloudArt({ stage, locale, reduce }: SceneProps) {
  const L = (en: string, id: string) => tx(locale, en, id)
  const moved = stage >= 1
  const piped = stage >= 2
  const scaled = stage >= 3
  const watch = stage >= 4

  const unitNames = [L('APP', 'APP'), L('DB', 'DB'), L('FILES', 'FILE'), L('MAIL', 'EMAIL'), L('LEGACY', 'LAMA')]
  const verdict = [L('MOVE', 'PINDAH'), L('MOVE', 'PINDAH'), L('MOVE', 'PINDAH'), L('KEEP', 'TAHAN'), L('RETIRE', 'PENSIUN')]
  const slotName = [L('APP', 'APP'), L('DB', 'DB'), L('FILES', 'FILE')]

  const panels = [
    [L('ASSESS', 'ASESMEN'), L('▸ Servers + data inventoried', '▸ Server dan data diinventaris'), L('▸ Dependencies mapped', '▸ Dependensi dipetakan'), L('▸ Move / keep / retire set', '▸ Status tiap sistem ditetapkan'), L('▸ Target cost estimated', '▸ Estimasi biaya target dibuat')],
    [L('MIGRATE', 'MIGRASI'), L('▸ Workloads moved in waves', '▸ Beban kerja dipindah bertahap'), L('▸ Each wave verified', '▸ Tiap gelombang diverifikasi'), L('▸ Old system kept as fallback', '▸ Sistem lama jadi cadangan'), L('▸ Cut-over in a quiet window', '▸ Cut-over di jam sepi')],
    [L('AUTOMATE', 'OTOMASI'), L('▸ Every change builds + tests', '▸ Tiap perubahan di-build + uji'), L('▸ Deploys the same every time', '▸ Deploy sama setiap kali'), L('▸ Infrastructure kept as code', '▸ Infrastruktur berupa kode'), L('▸ One-step rollback', '▸ Rollback satu langkah')],
    [L('SCALE', 'SKALA'), L('▸ Instances follow the load', '▸ Instans mengikuti beban'), L('▸ Health checks restart failures', '▸ Health check restart yang gagal'), L('▸ Limits stop runaway growth', '▸ Batas cegah lonjakan biaya'), L('▸ Quiet hours scale down', '▸ Jam sepi skala turun')],
    [L('OBSERVE', 'OBSERVASI'), L('▸ Uptime + latency tracked', '▸ Uptime + latensi dipantau'), L('▸ Spend vs budget alerts', '▸ Peringatan biaya vs anggaran'), L('▸ Logs searchable in one place', '▸ Log dicari di satu tempat'), L('▸ Monthly right-sizing review', '▸ Tinjauan right-sizing bulanan')],
  ]
  const trace = [L('ASSESS', 'ASESMEN'), L('MIGRATE', 'MIGRASI'), L('AUTOMATE', 'OTOMASI'), L('SCALE', 'SKALA'), L('OBSERVE', 'OBSERVASI')]

  return (
    <>
      <rect x="16" y="16" width="364" height="334" rx="10" className="mx-panel" />

      {/* on-prem rack */}
      <text x="78" y="46" className="mid sm">{L('ON-PREMISE', 'ON-PREMISE')}</text>
      <rect x="36" y="54" width="84" height="206" rx="6" fill="none" style={{ stroke: ink(0.4) }} strokeWidth="1" />
      {UNITS.map((_, i) => {
        const gone = moved && i < 3
        const retired = moved && i === 4
        return (
          <g key={i} className="mx-fade" style={{ opacity: gone ? 0.35 : retired ? 0.25 : 1 }}>
            <rect x="42" y={UY(i)} width="72" height="32" rx="3" className="mx-fill" style={{ fill: ink(0.07), stroke: ink(0.7) }} strokeWidth="1" strokeDasharray={gone ? '3 3' : undefined} />
            <text x="78" y={UY(i) + 20} className="mid sm">{unitNames[i]}</text>
            <circle cx="50" cy={UY(i) + 7} r="1.8" className={stage === 0 && !reduce ? 'ivss-rec' : undefined} style={{ fill: 'var(--fg)' }} />
            {retired && <path d={`M44 ${UY(i) + 2} L112 ${UY(i) + 30} M112 ${UY(i) + 2} L44 ${UY(i) + 30}`} style={{ stroke: 'var(--fg)' }} strokeWidth="1" fill="none" />}
          </g>
        )
      })}
      {/* inventory scan */}
      {stage === 0 && !reduce && (
        <rect x="38" width="80" height="2" style={{ fill: 'var(--fg)', opacity: 0.7 }}>
          <animate attributeName="y" values="58;256;58" dur="3.6s" repeatCount="indefinite" />
        </rect>
      )}
      {/* verdict chips */}
      {verdict.map((v, i) => (
        <g key={i} className="mx-fade" style={{ opacity: stage === 0 ? 1 : 0, transitionDelay: `${stage === 0 ? 300 + i * 260 : 0}ms` }}>
          <rect x="128" y={UY(i) + 8} width="56" height="16" rx="8" fill="none" style={{ stroke: i === 3 ? ink(0.5) : 'var(--fg)' }} strokeWidth="1" strokeDasharray={i >= 3 ? '3 3' : undefined} />
          <text x="156" y={UY(i) + 19} className={`mid sm ${i < 3 ? 'b' : ''}`} style={{ fontSize: 6.5 }}>{v}</text>
        </g>
      ))}

      {/* cloud region */}
      <rect x="196" y="40" width="168" height="188" rx="10" className="mx-fill" style={{ fill: ink(moved ? 0.04 : 0.015), stroke: moved ? 'var(--fg)' : ink(0.35) }} strokeWidth="1" strokeDasharray={moved ? undefined : '4 4'} />
      <text x="280" y="58" className="mid sm b">{L('CLOUD', 'CLOUD')}</text>
      {SLOT_Y.map((y, r) => SLOT_X.map((x, c) => {
        const first = r === 0
        if (first) {
          return (
            <g key={`${r}${c}`}>
              <rect x={x} y={y} width="42" height="28" rx="4" className="mx-fill" style={{ fill: ink(moved ? 0.14 : 0.02), stroke: moved ? 'var(--fg)' : ink(0.3), transitionDelay: `${500 + c * 200}ms` }} strokeWidth="1" strokeDasharray={moved ? undefined : '3 3'} />
              <text x={x + 21} y={y + 17} className="mid sm mx-fade" style={{ opacity: moved ? 1 : 0, transitionDelay: `${700 + c * 200}ms` }}>{slotName[c]}</text>
            </g>
          )
        }
        // autoscaled instances: ghost slot always, a live instance that comes and goes with the load
        return (
          <g key={`${r}${c}`}>
            <rect x={x} y={y} width="42" height="28" rx="4" fill="none" style={{ stroke: ink(0.3) }} strokeWidth="1" strokeDasharray="3 3" />
            {scaled && (
              <g opacity={reduce ? 1 : 0}>
                <rect x={x} y={y} width="42" height="28" rx="4" style={{ fill: ink(0.14), stroke: 'var(--fg)' }} strokeWidth="1" />
                <text x={x + 21} y={y + 17} className="mid sm">+1</text>
                {!reduce && <animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;.15;.55;.7;1" dur="6s" begin={`${c * 1.3}s`} repeatCount="indefinite" />}
              </g>
            )}
          </g>
        )
      }))}

      {/* migration wires + lifted workloads */}
      {[0, 1, 2].map(i => {
        const d = `M120 ${UY(i) + 16} C160 ${UY(i) + 16} 172 ${SLOT_Y[0] + 14} ${SLOT_X[i]} ${SLOT_Y[0] + 14}`
        return (
          <g key={i}>
            <g className="ivss-wire"><path d={d} className={stage === 1 ? 'flow' : ''} style={{ opacity: stage === 1 ? 1 : 0 }} /></g>
            {stage === 1 && !reduce && (
              <rect width="9" height="7" x="-4.5" y="-3.5" rx="1.5" style={{ fill: 'var(--fg)' }}>
                <animateMotion dur="2.2s" begin={`${i * 0.5}s`} repeatCount="indefinite" path={d} />
              </rect>
            )}
          </g>
        )
      })}

      {/* load curve (scale) */}
      <path d={LOAD} pathLength={1} fill="none" className="mx-draw" style={{ stroke: 'var(--fg)', strokeDasharray: 1, strokeDashoffset: scaled ? 0 : 1, opacity: scaled ? 0.9 : 0 }} strokeWidth="1.2" />
      <text x="208" y="84" className="sm mx-fade" style={{ opacity: scaled ? 0.8 : 0 }}>{L('LOAD', 'BEBAN')}</text>
      {scaled && !reduce && (
        <circle r="3" style={{ fill: 'var(--fg)' }}>
          <animateMotion dur="6s" repeatCount="indefinite" path={LOAD} />
        </circle>
      )}
      {watch && <text x="280" y="220" className="mid sm b">{L('ALL SERVICES HEALTHY', 'SEMUA LAYANAN SEHAT')}</text>}

      {/* CI/CD pipeline */}
      <g className="mx-fade" style={{ opacity: piped ? (watch ? 0 : 1) : 0 }}>
        {[[40, L('BUILD', 'BUILD')], [136, L('TEST', 'TES')], [236, L('DEPLOY', 'DEPLOY')]].map(([x, n], i) => (
          <g key={String(n)}>
            <rect x={Number(x)} y="282" width="62" height="26" rx="5" className="mx-fill" style={{ fill: stage >= 2 ? ink(0.12) : ink(0.02), stroke: 'var(--fg)', transitionDelay: `${i * 260}ms` }} strokeWidth="1" />
            <text x={Number(x) + 31} y="298" className="mid sm b">{n}</text>
          </g>
        ))}
        <g className="ivss-wire">
          <path d="M102 295 H136" className={stage === 2 ? 'flow' : ''} />
          <path d="M198 295 H236" className={stage === 2 ? 'flow' : ''} />
          <path d="M267 282 V228" className={stage === 2 ? 'flow' : ''} />
        </g>
        <text x="40" y="330" className="sm">{L('git push → live, same steps each time', 'git push → live, langkah sama tiap kali')}</text>
      </g>
      {piped && !watch && !reduce && [0, 1.5].map(b => (
        <circle key={b} r="3" style={{ fill: 'var(--fg)' }}>
          <animateMotion dur="3s" begin={`${b}s`} repeatCount="indefinite" path={PIPE} />
        </circle>
      ))}

      {/* observe: uptime heartbeat + budget */}
      <g className="mx-fade" style={{ opacity: watch ? 1 : 0 }}>
        <text x="44" y="268" className="sm">{L('UPTIME + LATENCY', 'UPTIME + LATENSI')}</text>
        <path d={BEAT} fill="none" style={{ stroke: 'var(--fg)' }} strokeWidth="1.2" strokeLinejoin="round" />
        <text x="214" y="268" className="sm">{L('SPEND VS BUDGET', 'BIAYA VS ANGGARAN')}</text>
        <rect x="214" y="282" width="136" height="9" rx="4.5" fill="none" style={{ stroke: ink(0.5) }} strokeWidth="1" />
        <rect x="214" y="282" width={watch ? 84 : 0} height="9" rx="4.5" style={{ fill: 'var(--fg)', transition: 'width 1s cubic-bezier(.2,.7,.2,1) .3s' }} />
        <line x1="322" y1="278" x2="322" y2="295" style={{ stroke: 'var(--fg)' }} strokeWidth="1" strokeDasharray="2 2" />
        <text x="322" y="306" className="mid sm">{L('ALERT AT 80%', 'PERINGATAN 80%')}</text>
      </g>
      {watch && !reduce && (
        <circle r="3" style={{ fill: 'var(--fg)' }}>
          <animateMotion dur="2.8s" repeatCount="indefinite" path={BEAT} />
        </circle>
      )}

      {/* right: stage detail */}
      <rect x="392" y="16" width="232" height="176" rx="10" className="mx-panel" />
      {panels.map((rows, i) => (
        <g key={i} className="mx-fade" style={{ opacity: stage === i ? 1 : 0 }}>
          <text x="404" y="36" className="b">{rows[0]}</text>
          {rows.slice(1).map((r, j) => <text key={j} x="404" y={68 + j * 26}>{r}</text>)}
        </g>
      ))}
      <line x1="404" y1="46" x2="612" y2="46" style={{ stroke: ink(0.22) }} strokeWidth="1" />

      {/* right: trace */}
      <rect x="392" y="204" width="232" height="146" rx="10" className="mx-panel" />
      <text x="404" y="223">{L('PROJECT TRACE', 'JEJAK PROYEK')}</text>
      {trace.map((row, i) => (
        <g key={i} className="mx-fade" style={{ opacity: stage >= i ? 1 : 0.15 }}>
          <rect x="404" y={231 + i * 23} width="208" height="19" rx="4" style={{ fill: stage === i ? ink(0.12) : ink(0.04) }} />
          <text x="414" y={244 + i * 23} className={stage === i ? 'b' : ''}>{`0${i + 1}  ${stage === i ? '▸ ' : ''}${row}`}</text>
        </g>
      ))}
    </>
  )
}
