'use client'

import { useMemo, useState } from 'react'
import { dailyBuckets, summarize, type Kind, type SendRec } from '@/lib/outreach'

// Statistics for /outreach/: KPI tiles + three dependency-free SVG/CSS charts in the site's black and white palette.

type T = Record<string, any>
const fill = (tpl: string, vars: Record<string, string | number>) => Object.entries(vars).reduce((s, [k, v]) => s.replace(`{${k}}`, String(v)), tpl)

const KIND_OPACITY: Record<Kind, number> = { pitch: 1, followup: 0.55, reply: 0.25 }
const HATCH = 'repeating-linear-gradient(135deg, var(--fg) 0 2px, transparent 2px 5px)'

function Swatch({ style }: { style: React.CSSProperties }) {
  return <span aria-hidden className="inline-block h-3 w-3 shrink-0 rounded-sm border" style={{ borderColor: 'var(--fg)', ...style }} />
}

function SendsChart({ history, days, t }: { history: SendRec[]; days: number; t: T }) {
  const buckets = useMemo(() => dailyBuckets(history, days), [history, days])
  const max = Math.max(0, ...buckets.map(b => b.total))
  const top = max <= 4 ? 4 : Math.ceil(max / 4) * 4
  const W = 640, H = 220, L = 30, R = 6, T0 = 10, B = 26
  const pw = W - L - R, ph = H - T0 - B
  const slot = pw / buckets.length, bw = Math.min(28, slot * 0.68)
  const y = (v: number) => T0 + ph * (1 - v / top)
  const step = days <= 7 ? 1 : days <= 14 ? 2 : 5
  const total = buckets.reduce((a, b) => a + b.total, 0)
  const names: Record<Kind, string> = { pitch: t.kindPitch, followup: t.kindFollowup, reply: t.kindReply }

  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={`${t.chartSendsTitle}. ${fill(t.chartSendsSummary, { n: total, d: days })}`}>
        {[0, 0.25, 0.5, 0.75, 1].map(f => (
          <g key={f}>
            <line x1={L} x2={W - R} y1={y(top * f)} y2={y(top * f)} style={{ stroke: 'var(--line)' }} strokeWidth={1} />
            <text x={L - 6} y={y(top * f) + 4} textAnchor="end" fontSize={11} style={{ fill: 'var(--faint)' }}>{Math.round(top * f)}</text>
          </g>
        ))}
        {buckets.map((b, i) => {
          const cx = L + slot * i + slot / 2
          let acc = 0
          return (
            <g key={b.day}>
              <title>{`${b.day}: ${b.total} (${names.pitch} ${b.pitch}, ${names.followup} ${b.followup}, ${names.reply} ${b.reply})`}</title>
              {(['pitch', 'followup', 'reply'] as Kind[]).map(k => {
                if (!b[k]) return null
                const y1 = y(acc + b[k]), h = y(acc) - y1
                acc += b[k]
                return <rect key={k} x={cx - bw / 2} y={y1} width={bw} height={Math.max(h, 0)} rx={1.5} style={{ fill: 'var(--fg)', fillOpacity: KIND_OPACITY[k] }} />
              })}
              {(i % step === 0 || i === buckets.length - 1) && (
                <text x={cx} y={H - 8} textAnchor="middle" fontSize={11} style={{ fill: 'var(--faint)' }}>{`${b.day.slice(8)}/${b.day.slice(5, 7)}`}</text>
              )}
            </g>
          )
        })}
      </svg>
      <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs" style={{ color: 'var(--muted)' }}>
        {(['pitch', 'followup', 'reply'] as Kind[]).map(k => (
          <li key={k} className="inline-flex items-center gap-1.5"><Swatch style={{ background: 'var(--fg)', opacity: KIND_OPACITY[k] }} /> {names[k]}</li>
        ))}
      </ul>
    </div>
  )
}

function Outcomes({ s, t }: { s: ReturnType<typeof summarize>; t: T }) {
  const total = s.byStatus.approved + s.byStatus.pending + s.byStatus.rejected
  const segs: [string, number, React.CSSProperties][] = [
    [t.statusApproved, s.byStatus.approved, { background: 'var(--fg)' }],
    [t.statusPending, s.byStatus.pending, { background: 'var(--line-strong)' }],
    [t.statusRejected, s.byStatus.rejected, { backgroundImage: HATCH }],
  ]
  return (
    <div>
      <div className="flex h-7 w-full overflow-hidden rounded-md border" style={{ borderColor: 'var(--fg)' }} role="img"
        aria-label={segs.map(([l, n]) => `${l} ${n}`).join(', ')}>
        {segs.map(([l, n, st]) => n > 0 && <div key={l} title={`${l}: ${n}`} style={{ width: `${(n / total) * 100}%`, ...st }} />)}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs" style={{ color: 'var(--muted)' }}>
        {segs.map(([l, n, st]) => (
          <li key={l} className="inline-flex items-center gap-1.5"><Swatch style={st} /> {l} <span className="tabular-nums" style={{ color: 'var(--fg)' }}>{n}</span> <span className="tabular-nums">({Math.round((n / total) * 100)}%)</span></li>
        ))}
      </ul>
    </div>
  )
}

function Funnel({ s, t }: { s: ReturnType<typeof summarize>; t: T }) {
  const rows: [string, number][] = [[t.funnelContacted, s.funnel.contacted], [t.funnelFollowup, s.funnel.followup], [t.funnelReply, s.funnel.reply], [t.funnelApproved, s.funnel.approved]]
  const base = Math.max(1, s.funnel.contacted)
  return (
    <ul className="space-y-3">
      {rows.map(([l, n]) => (
        <li key={l}>
          <div className="flex items-baseline justify-between text-xs"><span style={{ color: 'var(--muted)' }}>{l}</span><span className="tabular-nums">{n}</span></div>
          <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full" style={{ background: 'var(--line)' }}>
            <div className="h-full rounded-full" style={{ width: `${(n / base) * 100}%`, background: 'var(--fg)' }} />
          </div>
        </li>
      ))}
    </ul>
  )
}

export function OutreachStats({ history, t }: { history: SendRec[]; t: T }) {
  const [days, setDays] = useState(14)
  const s = useMemo(() => summarize(history), [history])
  const kpis: [string, string, string?][] = [
    [t.kpiToday, String(s.sentToday)],
    [t.kpi7d, String(s.sent7)],
    [t.kpiContacted, String(s.contacted)],
    [t.kpiApproval, s.approvalRate === null ? '–' : `${s.approvalRate}%`, s.approvalRate === null ? t.kpiApprovalNone : fill(t.kpiApprovalNote, { a: s.byStatus.approved, d: s.decided })],
  ]
  const card = 'rounded-2xl border p-4 sm:p-5'
  return (
    <div className="space-y-4">
      <div aria-live="polite" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {kpis.map(([l, v, note]) => (
          <div key={l} className={card} style={{ borderColor: 'var(--line)' }}>
            <p className="t-eyebrow">{l}</p>
            <p className="mt-2 text-2xl font-medium tabular-nums">{v}</p>
            {note && <p className="mt-1 text-xs" style={{ color: 'var(--faint)' }}>{note}</p>}
          </div>
        ))}
      </div>

      {history.length === 0 ? (
        <p className="text-sm" style={{ color: 'var(--faint)' }}>{t.noData}</p>
      ) : (
        <>
          <div className={card} style={{ borderColor: 'var(--line)' }}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="t-eyebrow">{t.chartSendsTitle}</h3>
              <div role="group" aria-label={t.chartSendsTitle} className="flex gap-1.5">
                {([[7, t.range7], [14, t.range14], [30, t.range30]] as [number, string][]).map(([d, l]) => (
                  <button key={d} type="button" aria-pressed={days === d} onClick={() => setDays(d)}
                    className={`btn !min-h-[34px] !px-3 !text-xs ${days === d ? 'btn-solid' : ''}`}>{l}</button>
                ))}
              </div>
            </div>
            <div className="mt-4"><SendsChart history={history} days={days} t={t} /></div>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <div className={card} style={{ borderColor: 'var(--line)' }}>
              <h3 className="t-eyebrow mb-4">{t.outcomesTitle}</h3>
              <Outcomes s={s} t={t} />
            </div>
            <div className={card} style={{ borderColor: 'var(--line)' }}>
              <h3 className="t-eyebrow mb-4">{t.funnelTitle}</h3>
              <Funnel s={s} t={t} />
            </div>
          </div>
        </>
      )}
      <p className="text-xs" style={{ color: 'var(--faint)' }}>{t.statsNote}</p>
    </div>
  )
}
