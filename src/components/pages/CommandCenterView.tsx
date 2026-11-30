'use client'

import { useEffect, useMemo, useState } from 'react'
import { ArrowUpRight, FileText, Handshake, MessageSquare, ClipboardList, Send, StickyNote, Users, Lock as LockIcon } from 'lucide-react'
import { PageShell } from '@/components/ui/PageShell'
import { Gate } from '@/components/pages/BillingView'
import { isUnlocked, lock } from '@/lib/admin-auth'
import { FROM_CC_KEY } from '@/components/ui/BackToCommand'
import { READS_URL, formatDuration, loadSeeds } from '@/lib/reads'
import { VISITS_BASE } from '@/lib/reads-seed'

type Item = { slug: string; name: string }
type Seeds = NonNullable<Awaited<ReturnType<typeof loadSeeds>>>

const SHORTCUTS = [
  { href: '/clients/', label: 'Clients', note: 'Client management cards', Icon: Users },
  { href: '/notes/', label: 'Notes', note: 'Private company notes (encrypted)', Icon: StickyNote },
  { href: '/billing/', label: 'Billing', note: 'Invoice + receipt generator', Icon: FileText },
  { href: '/partnership/', label: 'Partnership', note: 'Partnership program', Icon: Handshake },
  { href: '/website-form/', label: 'Website Form', note: 'Website order form (ID)', Icon: ClipboardList },
  { href: '/chat/', label: 'Admin Chat', note: 'Live support inbox', Icon: MessageSquare },
  { href: '/outreach/', label: 'D2C - Outreach', note: 'Send template messages, track approved / rejected', Icon: Send },
]

const fmtN = new Intl.NumberFormat('id-ID')
const hours = (s: number) => s / 3600

export function CommandCenterView({ projects, articles }: { projects: Item[]; articles: Item[] }) {
  const [auth, setAuth] = useState<'check' | 'locked' | 'open'>('check')
  useEffect(() => {
    setAuth(isUnlocked() ? 'open' : 'locked')
  }, [])
  return (
    <PageShell narrow={auth !== 'open'} eyebrow="Admin" title="Command Center">
      {auth === 'open' ? <Dashboard projects={projects} articles={articles} /> : auth === 'locked' ? <Gate onOpen={() => setAuth('open')} /> : null}
    </PageShell>
  )
}

async function getJson(url: string): Promise<any> {
  try { const r = await fetch(url, { cache: 'no-store' }); return r.ok ? await r.json() : null } catch { return null }
}

function Dashboard({ projects, articles }: { projects: Item[]; articles: Item[] }) {
  const [seeds, setSeeds] = useState<Seeds | null>(null)
  const [visits, setVisits] = useState<number | null>(null)
  const [series, setSeries] = useState<number[]>([])
  const [totals, setTotals] = useState<{ archive: { s: number; r: number }; articles: { s: number; r: number } } | null>(null)
  const [per, setPer] = useState<{ archive: Record<string, number>; articles: Record<string, number> }>({ archive: {}, articles: {} })
  const [updated, setUpdated] = useState<Date | null>(null)

  useEffect(() => { loadSeeds().then(setSeeds) }, [])

  // fast poll: visits + totals
  useEffect(() => {
    if (!READS_URL) return
    let stop = false
    const tick = async () => {
      if (stop || document.visibilityState === 'hidden') return
      const [v, a, b] = await Promise.all([
        getJson(`${READS_URL}/api/visits`),
        getJson(`${READS_URL}/api/reads?scope=archive`),
        getJson(`${READS_URL}/api/reads?scope=articles`),
      ])
      if (stop) return
      if (typeof v?.visits === 'number') { setVisits(v.visits); setSeries(s => [...s, v.visits].slice(-30)) }
      if (a && b) setTotals({ archive: { s: a.seconds, r: a.readers }, articles: { s: b.seconds, r: b.readers } })
      setUpdated(new Date())
    }
    tick()
    const id = setInterval(tick, 10_000)
    return () => { stop = true; clearInterval(id) }
  }, [])

  // slow poll: per-page read time
  useEffect(() => {
    if (!READS_URL) return
    let stop = false
    const run = async () => {
      if (stop || document.visibilityState === 'hidden') return
      const next = { archive: {} as Record<string, number>, articles: {} as Record<string, number> }
      const jobs: [ 'archive' | 'articles', string ][] = [
        ...projects.map(p => ['archive', p.slug] as ['archive', string]),
        ...articles.map(a => ['articles', a.slug] as ['articles', string]),
      ]
      for (let i = 0; i < jobs.length; i += 8) {
        await Promise.all(jobs.slice(i, i + 8).map(async ([scope, slug]) => {
          const j = await getJson(`${READS_URL}/api/reads?scope=${scope}&slug=${encodeURIComponent(slug)}`)
          if (typeof j?.seconds === 'number') next[scope][slug] = j.seconds
        }))
      }
      if (!stop) setPer(next)
    }
    run()
    const id = setInterval(run, 60_000)
    return () => { stop = true; clearInterval(id) }
  }, [projects, articles])

  const top = (items: Item[], scope: 'archive' | 'articles') =>
    items
      .map(i => ({ label: i.name, value: hours((seeds?.[scope].slugs[i.slug] ?? 0) + (per[scope][i.slug] ?? 0)) }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 8)

  const topProjects = useMemo(() => top(projects, 'archive'), [projects, seeds, per]) // eslint-disable-line react-hooks/exhaustive-deps
  const topArticles = useMemo(() => top(articles, 'articles'), [articles, seeds, per]) // eslint-disable-line react-hooks/exhaustive-deps

  const archiveS = totals && seeds ? seeds.archive.total + totals.archive.s : null
  const articlesS = totals && seeds ? seeds.articles.total + totals.articles.s : null
  const totalVisits = visits == null ? null : VISITS_BASE + visits

  return (
    <div className="space-y-14">
      {/* shortcuts */}
      <section>
        <div className="mb-5 flex items-center justify-between">
          <p className="t-eyebrow">Shortcuts</p>
          <button type="button" onClick={() => { lock(); window.location.reload() }} className="t-eyebrow inline-flex items-center gap-2 rounded-full border px-3 py-1.5 transition-colors hover:bg-white hover:text-black" style={{ borderColor: 'var(--line-strong)' }}>
            <LockIcon size={12} /> Lock
          </button>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {SHORTCUTS.map(({ href, label, note, Icon }) => (
            <a key={href} href={href} onClick={() => { try { sessionStorage.setItem(FROM_CC_KEY, '1') } catch { /* ignore */ } }} className="group flex items-center justify-between gap-4 rounded-2xl border p-6 transition-colors hover:bg-white hover:text-black"
              style={{ borderColor: 'var(--line)' }}>
              <span className="flex items-center gap-4">
                <Icon size={22} />
                <span>
                  <span className="block text-lg font-medium">{label}</span>
                  <span className="block text-sm" style={{ color: 'var(--faint)' }}>{note}</span>
                </span>
              </span>
              <ArrowUpRight size={18} className="shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </a>
          ))}
        </div>
      </section>

      {/* stats */}
      <section>
        <div className="mb-5 flex items-baseline justify-between">
          <p className="t-eyebrow">Live stats</p>
          <span className="text-xs tabular-nums" style={{ color: 'var(--faint)' }}>
            {!READS_URL ? 'reads-api not configured' : updated ? `updated ${updated.toLocaleTimeString('en-GB')}` : 'loading…'}
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <Stat label="Total web visits" value={totalVisits == null ? '—' : fmtN.format(totalVisits)} sub="live" />
          <Stat label="Articles read" value={articlesS == null ? '—' : formatDuration(articlesS)} sub={totals ? `${totals.articles.r} reading now` : ''} />
          <Stat label="Project archive reads" value={archiveS == null ? '—' : formatDuration(archiveS)} sub={totals ? `${totals.archive.r} reading now` : ''} />
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <Card title="Visits, live trend (this session)">
            <Spark data={series} />
          </Card>
          <Card title="Total read time (hours)">
            <Bars rows={[
              { label: 'Articles', value: articlesS == null ? 0 : hours(articlesS) },
              { label: 'Project archive', value: archiveS == null ? 0 : hours(archiveS) },
            ]} unit="h" />
          </Card>
          <Card title="Top articles by read time (h)"><Bars rows={topArticles} unit="h" /></Card>
          <Card title="Top projects by read time (h)"><Bars rows={topProjects} unit="h" /></Card>
        </div>
      </section>
    </div>
  )
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-2xl border p-6" style={{ borderColor: 'var(--line)' }}>
      <p className="t-eyebrow">{label}</p>
      <p className="mt-3 text-[clamp(1.4rem,3.2vw,2rem)] font-medium tabular-nums">{value}</p>
      <p className="mt-1 text-xs" style={{ color: 'var(--faint)' }}>{sub || ' '}</p>
    </div>
  )
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border p-6" style={{ borderColor: 'var(--line)' }}>
      <p className="t-eyebrow mb-5">{title}</p>
      {children}
    </div>
  )
}

/** Line chart of visit samples (one every 10 s). Needs 2+ points. */
function Spark({ data }: { data: number[] }) {
  const W = 400, H = 120, P = 6
  if (data.length < 2) return <p className="py-10 text-sm" style={{ color: 'var(--faint)' }}>Collecting samples… (one every 10 s)</p>
  const lo = Math.min(...data), hi = Math.max(...data), span = Math.max(1, hi - lo)
  const pts = data.map((v, i) => [P + (i * (W - 2 * P)) / (data.length - 1), H - P - ((v - lo) / span) * (H - 2 * P)])
  const line = pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Visits trend">
        <polygon points={`${P},${H - P} ${line} ${W - P},${H - P}`} fill="currentColor" opacity="0.08" />
        <polyline points={line} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
        <circle cx={pts[pts.length - 1][0]} cy={pts[pts.length - 1][1]} r="3.5" fill="currentColor" />
      </svg>
      <p className="mt-2 text-xs tabular-nums" style={{ color: 'var(--faint)' }}>+{fmtN.format(hi - lo)} new visits in this window</p>
    </div>
  )
}

function Bars({ rows, unit }: { rows: { label: string; value: number }[]; unit: string }) {
  const max = Math.max(1, ...rows.map(r => r.value))
  if (!rows.length) return <p className="text-sm" style={{ color: 'var(--faint)' }}>No data</p>
  return (
    <ul className="space-y-3">
      {rows.map(r => (
        <li key={r.label}>
          <div className="mb-1 flex justify-between gap-3 text-xs">
            <span className="truncate">{r.label}</span>
            <span className="tabular-nums" style={{ color: 'var(--muted)' }}>{fmtN.format(Math.round(r.value))}{unit}</span>
          </div>
          <div className="h-2 rounded-full" style={{ background: 'var(--line)' }}>
            <div className="h-2 rounded-full" style={{ width: `${(r.value / max) * 100}%`, background: 'var(--fg)', transition: 'width .6s' }} />
          </div>
        </li>
      ))}
    </ul>
  )
}
