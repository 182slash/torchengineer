import { ink, tx, type SceneProps } from '../mechanism/shared'

/*
 * AI solutions — messy repetitive tasks are listed, one is picked, an assistant is built with a human
 * review gate, piloted on real work (unsure cases go to a person), and measured against a baseline.
 * Stage 0 find the work · 1 pick one · 2 build with review · 3 pilot · 4 measure + scale.
 */
const TASKS = [
  { x: 36, y: 64, en: 'EMAIL', id: 'EMAIL', r: -2.5 },
  { x: 148, y: 64, en: 'INVOICE', id: 'FAKTUR', r: 2 },
  { x: 260, y: 64, en: 'REPORT', id: 'LAPORAN', r: -1.5 },
  { x: 36, y: 130, en: 'SCHEDULE', id: 'JADWAL', r: 2.5 },
  { x: 148, y: 130, en: 'FORM', id: 'FORMULIR', r: -2 },
  { x: 260, y: 130, en: 'FAQ', id: 'FAQ', r: 1.5 },
]
const PICK = 1
const SEG = [44, 62, 50, 38, 64, 50]
const SEGX = SEG.map((_, i) => 36 + SEG.slice(0, i).reduce((a, b) => a + b, 0))
const PY = 166 // pipeline centre line

function Side({ stage, head, panels, trace }: { stage: number; head: string; panels: string[][]; trace: string[] }) {
  return (
    <>
      <rect x="392" y="16" width="232" height="176" rx="10" className="mx-panel" />
      {panels.map((rows, i) => (
        <g key={i} className="mx-fade" style={{ opacity: stage === i ? 1 : 0 }}>
          <text x="404" y="36" className="b">{rows[0]}</text>
          {rows.slice(1).map((r, j) => <text key={j} x="404" y={68 + j * 26}>{r}</text>)}
        </g>
      ))}
      <line x1="404" y1="46" x2="612" y2="46" style={{ stroke: ink(0.22) }} strokeWidth="1" />
      <rect x="392" y="204" width="232" height="146" rx="10" className="mx-panel" />
      <text x="404" y="223">{head}</text>
      {trace.map((row, i) => (
        <g key={row} className="mx-fade" style={{ opacity: stage >= i ? 1 : 0.15 }}>
          <rect x="404" y={231 + i * 23} width="208" height="19" rx="4" style={{ fill: stage === i ? ink(0.12) : ink(0.04) }} />
          <text x="414" y={244 + i * 23} className={stage === i ? 'b' : ''}>{`0${i + 1}  ${stage === i ? '▸ ' : ''}${row}`}</text>
        </g>
      ))}
    </>
  )
}

export function AiArt({ stage, locale, reduce }: SceneProps) {
  const L = (en: string, id: string) => tx(locale, en, id)
  const build = stage >= 2
  const live = stage >= 3
  const done = stage >= 4

  const panels = [
    [L('FIND THE WORK', 'TEMUKAN PEKERJAAN'), L('▸ Tasks listed with owners', '▸ Tugas didaftar + penanggung'), L('▸ Hours per task estimated', '▸ Perkiraan jam per tugas'), L('▸ Repeats and errors noted', '▸ Pengulangan + galat dicatat'), L('▸ Data and tools checked', '▸ Data dan alat diperiksa')],
    [L('PICK ONE', 'PILIH SATU'), L('▸ Value vs risk compared', '▸ Nilai vs risiko dibandingkan'), L('▸ One workflow chosen', '▸ Satu alur kerja dipilih'), L('▸ Success measure agreed', '▸ Ukuran sukses disepakati'), L('▸ Baseline recorded', '▸ Acuan awal dicatat')],
    [L('BUILD WITH REVIEW', 'BANGUN DENGAN TINJAUAN'), L('▸ Assistant shaped on your data', '▸ Asisten dibentuk dari data'), L('▸ Human approval step added', '▸ Langkah persetujuan manusia'), L('▸ Confidence threshold set', '▸ Ambang keyakinan ditetapkan'), L('▸ Test set prepared', '▸ Kumpulan uji disiapkan')],
    [L('PILOT', 'PILOT'), L('▸ Small group, real work', '▸ Kelompok kecil, kerja nyata'), L('▸ Unsure cases go to a person', '▸ Ragu → ditinjau orang'), L('▸ Feedback collected daily', '▸ Umpan balik dikumpulkan'), L('▸ Fixes shipped quickly', '▸ Perbaikan dirilis cepat')],
    [L('MEASURE AND SCALE', 'UKUR DAN PERLUAS'), L('▸ Compared with the baseline', '▸ Dibandingkan dengan acuan'), L('▸ Errors and rework counted', '▸ Galat dan ulang dihitung'), L('▸ Cost per task tracked', '▸ Biaya per tugas dilacak'), L('▸ Next workflow chosen', '▸ Alur berikutnya dipilih')],
  ]
  const trace = [L('FIND THE WORK', 'TEMUKAN PEKERJAAN'), L('PICK ONE', 'PILIH SATU'), L('BUILD WITH REVIEW', 'BANGUN + TINJAUAN'), L('PILOT', 'PILOT'), L('MEASURE + SCALE', 'UKUR + PERLUAS')]

  return (
    <>
      <rect x="16" y="16" width="364" height="334" rx="10" className="mx-panel" />

      {/* task cards: messy → tidy → one is picked and becomes the pipeline input */}
      {TASKS.map((t, i) => {
        const chosen = i === PICK
        const hot = chosen && stage >= 1
        const tr = chosen && build ? 'translate(-120px, 76px) rotate(0deg)' : `translate(0px, 0px) rotate(${stage >= 1 ? 0 : t.r}deg)`
        const op = chosen ? 1 : stage === 0 ? 1 : stage === 1 ? 0.2 : 0
        return (
          <g key={i} className="mx-mv" style={{ transformBox: 'fill-box', transformOrigin: 'center', transform: tr, opacity: op }}>
            <rect x={t.x} y={t.y} width="84" height="52" rx="6" className="mx-fill" style={{ fill: hot ? ink(0.12) : ink(0.04), stroke: hot ? 'var(--fg)' : ink(0.45) }} strokeWidth="1" />
            <text x={t.x + 42} y={t.y + 20} className={`mid sm ${hot ? 'b' : ''}`}>{L(t.en, t.id)}</text>
            <rect x={t.x + 12} y={t.y + 30} width="42" height="4" rx="2" style={{ fill: ink(0.25) }} />
            <rect x={t.x + 12} y={t.y + 38} width="28" height="4" rx="2" style={{ fill: ink(0.18) }} />
            {/* "again and again" loop mark */}
            <g transform={`translate(${t.x + 69} ${t.y + 38})`} className="mx-fade" style={{ opacity: stage === 0 ? 1 : 0 }}>
              <circle r="6" fill="none" style={{ stroke: 'var(--fg)' }} strokeWidth="1" strokeDasharray="7 5">
                {!reduce && <animateTransform attributeName="transform" type="rotate" from="0" to="360" dur={`${2.4 + i * 0.3}s`} repeatCount="indefinite" />}
              </circle>
            </g>
          </g>
        )
      })}

      {/* where the time goes (stages 0–1) */}
      <g className="mx-fade" style={{ opacity: stage <= 1 ? 1 : 0 }}>
        <text x="36" y="236">{L('WHERE THE TIME GOES', 'KE MANA WAKTU TERPAKAI')}</text>
        {SEG.map((w, i) => {
          const hot = stage >= 1 && i === PICK
          return (
            <rect key={i} x={SEGX[i]} y="246" width={w - 2} height="12" rx="2" className="mx-fill" style={{ fill: hot ? 'var(--fg)' : ink(0.14), stroke: hot ? 'var(--fg)' : ink(0.4) }} strokeWidth="1">
              {stage === 0 && !reduce && <animate attributeName="opacity" values=".45;1;.45" dur="2.4s" begin={`${i * 0.3}s`} repeatCount="indefinite" />}
            </rect>
          )
        })}
        <g className="mx-fade" style={{ opacity: stage === 0 ? 1 : 0 }}>
          <text x="198" y="282" className="mid sm">{L('SMALL TASKS · REPEATED EVERY WEEK', 'TUGAS KECIL · DIULANG TIAP MINGGU')}</text>
        </g>
        <g className="mx-fade" style={{ opacity: stage === 1 ? 1 : 0 }}>
          <path d={`M${SEGX[PICK] + 30} 262 V270`} fill="none" style={{ stroke: 'var(--fg)' }} strokeWidth="1" />
          <text x={SEGX[PICK] + 30} y="282" className="mid sm b">{L('HIGH VALUE · LOW RISK', 'NILAI TINGGI · RISIKO RENDAH')}</text>
        </g>
      </g>

      {/* the pipeline: input → assistant → human gate → output */}
      <g className="mx-fade" style={{ opacity: build ? 1 : 0 }}>
        <g className="ivss-wire">
          <path d={`M112 ${PY} H154`} className={live ? 'flow' : ''} />
          <path d={`M206 ${PY} H247`} className={live ? 'flow' : ''} />
          <path d={`M281 ${PY} H318`} className={live ? 'flow' : ''} />
        </g>
        {/* assistant */}
        <circle cx="180" cy={PY} r="26" className="mx-fill" style={{ fill: ink(0.1), stroke: 'var(--fg)' }} strokeWidth="1" />
        <circle cx="180" cy={PY} r="34" fill="none" style={{ stroke: live ? 'var(--fg)' : ink(0.3) }} strokeWidth="1" strokeDasharray="5 9">
          {!reduce && <animateTransform attributeName="transform" type="rotate" from={`0 180 ${PY}`} to={`360 180 ${PY}`} dur="6s" repeatCount="indefinite" />}
        </circle>
        <text x="180" y={PY + 3} className="mid sm b">{L('MODEL', 'MODEL')}</text>
        <text x="180" y="214" className="mid sm">{L('ASSISTANT', 'ASISTEN')}</text>
        {/* human review gate */}
        <circle cx="264" cy={PY} r="17" className="mx-fill" style={{ fill: ink(0.06), stroke: 'var(--fg)' }} strokeWidth="1.3" />
        <path d={`M257 ${PY} L262 ${PY + 5} L271 ${PY - 6}`} pathLength={1} fill="none" className="mx-draw" style={{ stroke: 'var(--fg)', strokeDasharray: 1, strokeDashoffset: build ? 0 : 1 }} strokeWidth="1.6" />
        <text x="264" y="204" className="mid sm b">{L('PERSON REVIEWS', 'MANUSIA MENINJAU')}</text>
        {live && !reduce && (
          <circle cx="264" cy={PY} fill="none" style={{ stroke: 'var(--fg)' }} strokeWidth="1">
            <animate attributeName="r" values="17;27" dur="2s" repeatCount="indefinite" />
            <animate attributeName="opacity" values=".6;0" dur="2s" repeatCount="indefinite" />
          </circle>
        )}
        {/* output */}
        <rect x="318" y="146" width="48" height="40" rx="6" className="mx-fill" style={{ fill: done ? 'var(--fg)' : ink(0.05), stroke: 'var(--fg)' }} strokeWidth="1" />
        <text x="342" y="170" className={`mid sm b ${done ? 'inv' : ''}`}>{L('DONE', 'SELESAI')}</text>
      </g>

      {/* stage 2: confidence threshold */}
      <g className="mx-fade" style={{ opacity: stage === 2 ? 1 : 0 }}>
        <text x="36" y="244">{L('CONFIDENCE THRESHOLD', 'AMBANG KEYAKINAN')}</text>
        <line x1="36" y1="262" x2="344" y2="262" style={{ stroke: ink(0.4) }} strokeWidth="1" />
        <line x1="36" y1="262" x2="240" y2="262" style={{ stroke: 'var(--fg)' }} strokeWidth="2" strokeDasharray="2 4" />
        <circle cx="240" cy="262" r="5" style={{ fill: 'var(--fg)' }}>
          {!reduce && stage === 2 && <animate attributeName="r" values="5;8;5" dur="1.6s" repeatCount="indefinite" />}
        </circle>
        <text x="138" y="284" className="mid sm">{L('BELOW: PERSON REVIEWS', 'DI BAWAH: DITINJAU ORANG')}</text>
        <text x="292" y="284" className="mid sm">{L('ABOVE: AUTO', 'DI ATAS: OTOMATIS')}</text>
      </g>

      {/* stage 3: review queue */}
      <g className="mx-fade" style={{ opacity: stage === 3 ? 1 : 0 }}>
        <rect x="222" y="226" width="84" height="56" rx="6" style={{ fill: ink(0.05), stroke: ink(0.5) }} strokeWidth="1" />
        {[0, 1, 2].map(i => (
          <rect key={i} x="234" y={236 + i * 14} width="60" height="6" rx="3" style={{ fill: i === 0 ? 'var(--fg)' : ink(0.2) }}>
            {i === 0 && !reduce && stage === 3 && <animate attributeName="opacity" values=".2;1;1;.2" keyTimes="0;.5;.9;1" dur="3.2s" begin="1.6s" repeatCount="indefinite" />}
          </rect>
        ))}
        <text x="264" y="298" className="mid sm">{L('REVIEW QUEUE', 'ANTREAN TINJAUAN')}</text>
        <text x="36" y="254" className="sm">{L('HIGH CONFIDENCE → AUTO', 'KEYAKINAN TINGGI → OTOMATIS')}</text>
        <text x="36" y="268" className="sm">{L('LOW CONFIDENCE → PERSON', 'KEYAKINAN RENDAH → MANUSIA')}</text>
      </g>

      {/* stage 4: before / after */}
      <g className="mx-fade" style={{ opacity: done ? 1 : 0 }}>
        <text x="36" y="236">{L('TIME PER TASK · ILLUSTRATIVE', 'WAKTU PER TUGAS · ILUSTRASI')}</text>
        <text x="36" y="258" className="sm">{L('BEFORE', 'SEBELUM')}</text>
        <rect x="104" y="249" width="240" height="10" rx="2" style={{ fill: ink(0.14), stroke: ink(0.5) }} strokeWidth="1" strokeDasharray="3 3" />
        <text x="36" y="284" className="sm b">{L('WITH AI', 'DENGAN AI')}</text>
        <rect x="104" y="275" height="10" rx="2" style={{ fill: 'var(--fg)', width: done ? 96 : 0, transition: 'width .9s cubic-bezier(.2,.7,.2,1) .3s' }} />
        <text x="358" y="284" className="mid b">✓</text>
        <text x="198" y="316" className="mid sm">{L('HUMAN REVIEW KEPT · CHECKED AGAINST THE BASELINE', 'TINJAUAN MANUSIA TETAP · DIBANDINGKAN DENGAN ACUAN')}</text>
      </g>

      {/* traffic through the pipeline */}
      {live && !reduce && (
        <>
          {[0, 1.05, 2.1].map(b => (
            <circle key={b} r="2.8" style={{ fill: 'var(--fg)' }}>
              <animateMotion dur="3.2s" begin={`${b}s`} repeatCount="indefinite" path={`M112 ${PY} H318`} />
            </circle>
          ))}
          {stage === 3 && (
            <circle r="2.8" style={{ fill: 'var(--fg)' }}>
              <animateMotion dur="3.2s" begin="1.6s" repeatCount="indefinite" path={`M112 ${PY} H264 V236`} />
            </circle>
          )}
        </>
      )}
      {live && reduce && [132, 226, 300].map(x => <circle key={x} cx={x} cy={PY} r="2.8" style={{ fill: 'var(--fg)' }} />)}

      <Side stage={stage} head={L('PROJECT TRACE', 'JEJAK PROYEK')} panels={panels} trace={trace} />
    </>
  )
}
