import { ink, tx, type SceneProps } from './shared'

/* FlowPilot — node graph. A run token travels the canvas; one step retries, then escalates to a human. */
type N = { id: string; x: number; y: number; at: number; en: string; idn: string; sub?: [string, string] }
const NODES: N[] = [
  { id: 'T', x: 24, y: 157, at: 0, en: 'TRIGGER', idn: 'PEMICU', sub: ['form · timer · hook', 'form · timer · hook'] },
  { id: 'R', x: 178, y: 157, at: 1, en: 'MATCH RULES', idn: 'COCOK ATURAN', sub: ['order steps', 'urutkan langkah'] },
  { id: 'A1', x: 332, y: 76, at: 2, en: 'UPDATE RECORD', idn: 'UBAH DATA', sub: ['action 1', 'tindakan 1'] },
  { id: 'A2', x: 332, y: 238, at: 2, en: 'SEND NOTICE', idn: 'KIRIM NOTIFIKASI', sub: ['action 2', 'tindakan 2'] },
  { id: 'O', x: 486, y: 76, at: 3, en: 'RECORDS OK', idn: 'DATA TERBARU' },
  { id: 'E', x: 486, y: 238, at: 4, en: 'EXCEPTION INBOX', idn: 'KOTAK PENGECUALIAN' },
]
const W = 118
const H = 46

const EDGES: { d: string; at: number }[] = [
  { d: 'M142 180H178', at: 1 },
  { d: 'M296 180C314 180 314 99 332 99', at: 2 },
  { d: 'M296 180C314 180 314 261 332 261', at: 2 },
  { d: 'M450 99H486', at: 3 },
  { d: 'M450 261H486', at: 4 },
]
// token journeys per stage: [path]
const TOKENS: Record<number, string[]> = {
  1: ['M142 180H178'],
  2: ['M296 180C314 180 314 99 332 99', 'M296 180C314 180 314 261 332 261'],
  3: ['M450 99H486'],
  4: ['M450 261H486'],
}

export function FlowPilotScene({ stage, locale, reduce }: SceneProps) {
  const L = (en: string, id: string) => tx(locale, en, id)
  const retry = stage === 2 ? '1/3' : stage === 3 ? '2/3' : ''
  const segs = [L('TRIGGER', 'PEMICU'), L('RULES', 'ATURAN'), L('ACTIONS', 'TINDAKAN'), L('RETRY', 'ULANG'), L('LOGGED', 'DICATAT')]

  return (
    <>
      {/* canvas dots */}
      <pattern id="fp-dots" width="16" height="16" patternUnits="userSpaceOnUse">
        <circle cx="1" cy="1" r="0.9" style={{ fill: ink(0.16) }} />
      </pattern>
      <rect x="16" y="16" width="608" height="276" rx="10" fill="url(#fp-dots)" style={{ stroke: ink(0.25) }} strokeWidth="1" />
      <text x="28" y="34" className="sm">{L('WORKFLOW CANVAS', 'KANVAS ALUR KERJA')}</text>

      {/* edges */}
      <g fill="none" strokeWidth="1.4">
        {EDGES.map(e => (
          <path key={e.d} d={e.d} className="mx-fade" style={{ stroke: stage >= e.at ? 'var(--fg)' : ink(0.25) }} strokeDasharray={stage >= e.at ? '1' : '4 4'} strokeLinecap="round" />
        ))}
      </g>

      {/* nodes */}
      {NODES.map(n => {
        const done = stage >= n.at
        const now = stage === n.at
        const solid = n.id === 'O' && stage >= 3
        return (
          <g key={n.id} className="mx-fade" style={{ opacity: done ? 1 : 0.45 }}>
            <rect x={n.x} y={n.y} width={W} height={H} rx="10" className="mx-fill" style={{ fill: solid ? 'var(--fg)' : done ? ink(0.08) : ink(0.025), stroke: now || solid ? 'var(--fg)' : ink(done ? 0.55 : 0.28) }} strokeWidth={now ? 1.8 : 1} />
            <circle cx={n.x} cy={n.y + H / 2} r="3" style={{ fill: done ? 'var(--fg)' : ink(0.3) }} />
            <circle cx={n.x + W} cy={n.y + H / 2} r="3" style={{ fill: done ? 'var(--fg)' : ink(0.3) }} />
            <text x={n.x + 12} y={n.y + 20} className={solid ? 'inv sm' : 'b sm'}>{L(n.en, n.idn)}</text>
            {n.sub && <text x={n.x + 12} y={n.y + 34} className="sm">{L(n.sub[0], n.sub[1])}</text>}
            {n.id === 'O' && <text x={n.x + 12} y={n.y + 34} className={solid ? 'inv sm' : 'sm'}>{stage >= 3 ? '✓ 12 rows' : '-'}</text>}
            {n.id === 'E' && <text x={n.x + 12} y={n.y + 34} className="sm">{stage >= 4 ? L('1 assigned', '1 ditugaskan') : '-'}</text>}
          </g>
        )
      })}

      {/* retry badge on action 2 */}
      <g className="mx-fade" style={{ opacity: stage === 2 || stage === 3 ? 1 : 0 }}>
        <g transform="translate(436 250)">
          <circle r="5" fill="none" style={{ stroke: 'var(--fg)' }} strokeWidth="1.4" strokeDasharray="9 7">
            {!reduce && <animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="1s" repeatCount="indefinite" />}
          </circle>
        </g>
        <text x="391" y="298" className="b sm mid">{`${L('RETRY', 'ULANG')} ${retry}`}</text>
      </g>
      <text x="391" y="298" className="b sm mid mx-fade" style={{ opacity: stage >= 4 ? 1 : 0 }}>{L('→ NEEDS REVIEW', '→ BUTUH TINJAUAN')}</text>

      {/* run tokens */}
      {!reduce && TOKENS[stage] && TOKENS[stage].map((p, i) => (
        <circle key={`${stage}-${i}`} r="4.5" style={{ fill: 'var(--fg)', stroke: 'var(--bg)' }} strokeWidth="1.5">
          <animateMotion path={p} dur="1.3s" fill="freeze" begin="0.15s" />
        </circle>
      ))}
      {stage === 0 && (
        <circle cx="86" cy="157" r="4.5" style={{ fill: 'var(--fg)', stroke: 'var(--bg)' }} strokeWidth="1.5" className="mx-fade" />
      )}

      {/* run history */}
      <rect x="16" y="306" width="608" height="42" rx="10" className="mx-panel" />
      <text x="28" y="331">{L('RUN #0417', 'EKSEKUSI #0417')}</text>
      {segs.map((s, i) => (
        <g key={s}>
          <rect x={150 + i * 94} y="320" width="84" height="12" rx="6" className="mx-fill" style={{ fill: stage >= i ? 'var(--fg)' : ink(0.1) }} />
          <text x={192 + i * 94} y="329" className={`mid sm ${stage >= i ? 'inv' : ''}`}>{s}</text>
        </g>
      ))}
    </>
  )
}
